/* eslint-disable @typescript-eslint/no-explicit-any */
/* ═══ ماژول گزارش‌ها ═══ */

export type ReportRange = "today" | "week" | "month" | "quarter" | "year" | "custom"

export const rangeOptions: { value: ReportRange; label: string }[] = [
  { value: "today", label: "امروز" },
  { value: "week", label: "هفته اخیر" },
  { value: "month", label: "ماه اخیر" },
  { value: "quarter", label: "۳ ماه اخیر" },
  { value: "year", label: "سال اخیر" },
]

import { listOrders, listPayments, listRefunds } from "./admin-orders"
import { listLeads } from "./admin-leads"
import { listTours } from "./tours-api"

export interface SalesPoint { label: string; value: number; count: number }
export interface TopTour { id: string; title: string; revenue: number; ordersCount: number }
export interface LeadConversion { total: number; converted: number; rate: number }

export interface SalesReport {
  totalRevenue: number
  totalOrders: number
  avgOrderValue: number
  revenueTrend: number
  ordersTrend: number
  growthRate: number
  trend: SalesPoint[]
  topTours: TopTour[]
}

export interface FinancialSummary {
  totalRevenue: number
  totalRefunded: number
  netRevenue: number
  pendingPayments: number
  successfulTransactions: number
  failedTransactions: number
  totalTransactions: number
  successRate: number
}

export interface PerformanceReport {
  leadConversion: LeadConversion
  topDestinations: { name: string; count: number; percentage: number }[]
  activeTours: number
  totalTours: number
  activeDestinations: number
  occupancyRate: number
}

/* ═══ گزارش فروش (از سفارش‌های ثبت‌شده) ═══ */
export function getSalesReport(): SalesReport {
  const orders = listOrders()

  const paidOrders = orders.filter((o) => o.paymentStatus === "paid" || o.paymentStatus === "partial")
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.paidAmount, 0)
  const totalOrders = paidOrders.length
  const avgOrderValue = totalOrders ? Math.round(totalRevenue / totalOrders) : 0

  // روند ماهانه (فعلاً داده نمونه — تا اتصال کامل ماژول سفارش‌ها به API)
  const trend: SalesPoint[] = [
    { label: "فروردین", value: 45_000_000, count: 12 },
    { label: "اردیبهشت", value: 62_000_000, count: 15 },
    { label: "خرداد", value: 48_000_000, count: 11 },
    { label: "تیر", value: 78_000_000, count: 19 },
    { label: "مرداد", value: 95_000_000, count: 22 },
    { label: "شهریور", value: 112_000_000, count: 25 },
  ]
  const last = trend[trend.length - 1]
  const prev = trend[trend.length - 2]
  const growthRate = prev?.value ? Math.round(((last.value - prev.value) / prev.value) * 100) : 0
  const ordersTrend = prev?.count ? Math.round(((last.count - prev.count) / prev.count) * 100) : 0

  const tourRevenue = new Map<string, { title: string; revenue: number; count: number }>()
  paidOrders.forEach((o) => {
    const existing = tourRevenue.get(o.tourTitle) || { title: o.tourTitle, revenue: 0, count: 0 }
    existing.revenue += o.paidAmount
    existing.count += 1
    tourRevenue.set(o.tourTitle, existing)
  })

  const topTours: TopTour[] = Array.from(tourRevenue.entries())
    .map(([id, data]) => ({ id, title: data.title, revenue: data.revenue, ordersCount: data.count }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)

  return { totalRevenue, totalOrders, avgOrderValue, revenueTrend: growthRate, ordersTrend, growthRate, trend, topTours }
}

/* ═══ گزارش مالی ═══ */
export function getFinancialReport(): FinancialSummary {
  const payments = listPayments()
  const refunds = listRefunds()
  const orders = listOrders()

  const successful = payments.filter((p) => p.status === "success")
  const failed = payments.filter((p) => p.status === "failed")
  const completedRefunds = refunds.filter((r) => r.status === "completed")

  const totalRevenue = successful.reduce((sum, p) => sum + p.amount, 0)
  const totalRefunded = completedRefunds.reduce((sum, r) => sum + r.amount, 0)
  const netRevenue = totalRevenue - totalRefunded
  const pendingPayments = orders
    .filter((o) => o.paymentStatus === "unpaid")
    .reduce((sum, o) => sum + o.totalAmount, 0)

  const totalTransactions = successful.length + failed.length
  const successRate = totalTransactions ? Math.round((successful.length / totalTransactions) * 100) : 0

  return {
    totalRevenue, totalRefunded, netRevenue, pendingPayments,
    successfulTransactions: successful.length, failedTransactions: failed.length,
    totalTransactions, successRate,
  }
}

/* ═══ گزارش عملکرد — async با داده واقعی تورها + لیدها ═══ */
export async function getPerformanceReport(): Promise<PerformanceReport> {
  const [leads, toursRes] = await Promise.all([
    listLeads().catch(() => []),
    listTours("page=1&limit=100").catch(() => ({ data: [] as any[], meta: null })),
  ])
  const tours = toursRes.data ?? []

  const converted = leads.filter((l) => l.status === "converted").length
  const rate = leads.length ? Math.round((converted / leads.length) * 100) : 0

  const destMap = new Map<string, number>()
  tours.forEach((t: any) => {
    const name = t.destination?.name || "بدون مقصد"
    destMap.set(name, (destMap.get(name) || 0) + 1)
  })
  const topDestinations = Array.from(destMap.entries())
    .map(([name, count]) => ({ name, count, percentage: tours.length ? Math.round((count / tours.length) * 100) : 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const activeTours = tours.filter((t: any) => t.status === "PUBLISHED" || t.status === "SELLING").length

  // ضریب اشغال از ظرفیت تاریخ‌های واقعی تور
  let occSum = 0
  let occCount = 0
  tours.forEach((t: any) => {
    const dates = t.dates ?? []
    const cap = dates.reduce((s: number, d: any) => s + (d.totalCapacity || 0), 0)
    const rem = dates.reduce((s: number, d: any) => s + (d.remainingCapacity || 0), 0)
    if (cap > 0) { occSum += ((cap - rem) / cap) * 100; occCount++ }
  })
  const occupancyRate = occCount ? Math.round(occSum / occCount) : 0

  return {
    leadConversion: { total: leads.length, converted, rate },
    topDestinations,
    activeTours,
    totalTours: tours.length,
    activeDestinations: destMap.size,
    occupancyRate,
  }
}

/* ═══ Export به CSV ═══ */
export function exportToCSV(headers: string[], rows: string[][], filename: string): void {
  const bom = "\uFEFF"
  const csvContent =
    bom +
    [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n")

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function faPrice(v: number): string {
  return `${new Intl.NumberFormat("fa-IR").format(v)} ریال`
}

export function faNum(v: number): string {
  return new Intl.NumberFormat("fa-IR").format(v)
}
