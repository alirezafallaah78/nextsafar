import { api } from "@/lib/api"

/* ═══ Types ═══ */

export interface DashboardData {
  overview: {
    activeTours: number
    tourBookings: number
    visaBookings: number
    totalHotels: number
    totalUsers: number
    totalOrders: number
    totalRevenue: number
    pendingOrders: number
    activeVisaCases: number
  }
  recentOrders: any[]
  recentLeads: any[]
  activity: any[]
}

export type RevenueRange = "weekly" | "monthly" | "yearly"

export interface RevenuePoint {
  label: string
  value: number
  date: string
}

export interface RevenueRangeOption {
  value: RevenueRange
  label: string
}

/* ═══ Constants ═══ */

export const revenueRanges: RevenueRangeOption[] = [
  { value: "weekly", label: "هفته اخیر" },
  { value: "monthly", label: "ماه اخیر" },
  { value: "yearly", label: "سال اخیر" },
]

/* ═══ Dashboard Stats ═══ */

export async function getAdminDashboard(): Promise<DashboardData> {
  try {
    const response = await api.get("/admin/dashboard")
    const data = response.data?.data || response.data

    return {
      overview: {
        totalUsers: data.overview?.totalUsers || 0,
        totalOrders: data.overview?.totalOrders || 0,
        totalRevenue: data.overview?.totalRevenue || 0,
        pendingOrders: data.overview?.pendingOrders || 0,
        activeVisaCases: data.overview?.activeVisaCases || 0,
        totalHotels: data.overview?.totalHotels || 0,
        activeTours: data.overview?.totalTours || 0,
        tourBookings: data.overview?.tourBookings || 0,
        visaBookings: data.overview?.visaBookings || 0,
      },
      recentOrders: data.recentOrders || [],
      recentLeads: data.recentLeads || [],
      activity: data.activity || [],
    }
  } catch (error) {
    console.error("getAdminDashboard error:", error)
    return {
      overview: {
        activeTours: 0,
        tourBookings: 0,
        visaBookings: 0,
        totalHotels: 0,
        totalUsers: 0,
        totalOrders: 0,
        totalRevenue: 0,
        pendingOrders: 0,
        activeVisaCases: 0,
      },
      recentOrders: [],
      recentLeads: [],
      activity: [],
    }
  }
}

/* ═══ Revenue Series ═══ */

/**
 * سری درآمد واقعی از API (/admin/reports/revenue)
 * خروجی API آبجکت revenueByDay است؛ اینجا به نقاط نمودار تبدیل می‌شود
 */
export async function getRevenueSeries(range: RevenueRange): Promise<RevenuePoint[]> {
  try {
    const response = await api.get("/admin/reports/revenue", {
      params: { range },
    })

    const data = response.data?.data || response.data
    const byDay: Record<string, number> = data?.revenueByDay || {}
    return buildSeriesFromRevenueByDay(range, byDay)
  } catch (error) {
    console.error("getRevenueSeries error:", error)
    // به‌جای داده جعلی، سری خالی برمی‌گردانیم تا چارت حالت «داده‌ای نیست» نشان دهد
    return []
  }
}

/** کلید روز محلی به‌صورت YYYY-MM-DD */
function dayKey(d: Date): string {
  return d.toLocaleDateString("en-CA")
}

/** تبدیل revenueByDay به نقاط نمودار (روزهای بدون فروش = صفر) */
function buildSeriesFromRevenueByDay(
  range: RevenueRange,
  byDay: Record<string, number>
): RevenuePoint[] {
  const now = new Date()
  const points: RevenuePoint[] = []

  const sumLastDays = (end: Date, days: number) => {
    let sum = 0
    for (let i = 0; i < days; i++) {
      const d = new Date(end)
      d.setDate(d.getDate() - i)
      sum += Number(byDay[dayKey(d)] || 0)
    }
    return sum
  }

  if (range === "weekly") {
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(date.getDate() - i)
      points.push({
        label: date.toLocaleDateString("fa-IR", { weekday: "short" }),
        value: Number(byDay[dayKey(date)] || 0),
        date: dayKey(date),
      })
    }
  } else if (range === "monthly") {
    for (let i = 3; i >= 0; i--) {
      const end = new Date(now)
      end.setDate(end.getDate() - i * 7)
      points.push({
        label: `هفته ${4 - i}`,
        value: sumLastDays(end, 7),
        date: dayKey(end),
      })
    }
  } else {
    for (let i = 11; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0)
      let sum = 0
      for (const [day, value] of Object.entries(byDay)) {
        const d = new Date(`${day}T00:00:00`)
        if (d >= start && d <= end) sum += Number(value) || 0
      }
      points.push({
        label: start.toLocaleDateString("fa-IR", { month: "long" }),
        value: sum,
        date: dayKey(start),
      })
    }
  }

  return points
}

/**
 * تولید داده‌های نمونه برای نمودار درآمد
 */
function generateFallbackRevenueData(range: RevenueRange): RevenuePoint[] {
  const now = new Date()
  const points: RevenuePoint[] = []

  if (range === "weekly") {
    // 7 روز اخیر
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(date.getDate() - i)
      const dayName = date.toLocaleDateString("fa-IR", { weekday: "short" })
      points.push({
        label: dayName,
        value: Math.floor(Math.random() * 50000000) + 10000000,
        date: date.toISOString().split("T")[0],
      })
    }
  } else if (range === "monthly") {
    // 30 روز اخیر (نمایش هفتگی)
    for (let i = 3; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(date.getDate() - i * 7)
      const weekStart = new Date(date)
      weekStart.setDate(weekStart.getDate() - 6)
      points.push({
        label: `هفته ${4 - i}`,
        value: Math.floor(Math.random() * 200000000) + 50000000,
        date: weekStart.toISOString().split("T")[0],
      })
    }
  } else if (range === "yearly") {
    // 12 ماه اخیر
    const monthNames = [
      "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
      "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
    ]
    const currentMonth = now.getMonth()
    for (let i = 11; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12
      points.push({
        label: monthNames[monthIndex],
        value: Math.floor(Math.random() * 500000000) + 100000000,
        date: `${now.getFullYear()}-${String(monthIndex + 1).padStart(2, "0")}-01`,
      })
    }
  }

  return points
}

/**
 * Sync version برای سازگاری با کد قدیمی
 */
export function getRevenueSeriesSync(range: RevenueRange): RevenuePoint[] {
  return generateFallbackRevenueData(range)
}

/* ═══ تایپ ردیف‌ها برای کامپوننت‌های لیست/چارت داشبورد ═══ */
export interface OrderRow {
  id: string
  customer: string
  tour: string
  date: string
  amount: number
  status: string
}

export interface TripRow {
  id: string
  destination: string
  startDate: string
  endDate: string
  booked: number
  capacity: number
}

export interface LeadRow {
  id: string
  name: string
  phone: string
  message: string
  type: string
  createdAt: string
}

export interface ActivityRow {
  id: string
  type: "success" | "info" | "warning" | "danger"
  title: string
  description: string
  time: string
}

export interface DestinationPoint {
  name: string
  value: number
}
