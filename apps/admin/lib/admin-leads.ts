/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from "./api"

export type LeadStatus = "new" | "contacted" | "converted" | "closed"

export interface LeadNote { id: string; text: string; author: string; createdAt: string }

export interface LeadPayment {
  orderId: string
  orderNumber?: string
  paymentId?: string
  gatewayUrl: string
  amountToman: number
  amountIRR?: number
  gatewayAmount?: number
  gatewayCurrency?: string
  mock?: boolean
  description?: string
  createdAt?: string
  reused?: boolean
}

export interface LeadRecord {
  id: string
  name: string
  mobile: string
  email?: string
  type: string
  subject: string
  message: string
  source: string
  status: LeadStatus
  notes: LeadNote[]
  payload: Record<string, any>
  payment?: LeadPayment | null
  preferredDate?: string
  passengerCount?: number
  relatedTourId?: string
  relatedHotelId?: string
  createdAt: string
}

export const leadStatusMap: Record<LeadStatus, { label: string; variant: "info" | "outline" | "success" | "secondary" }> = {
  new:       { label: "جدید",            variant: "info" },
  contacted: { label: "تماس گرفته شد",   variant: "outline" },
  converted: { label: "تبدیل به سفارش",  variant: "success" },
  closed:    { label: "بسته شده",        variant: "secondary" },
}

export const leadTypeMap: Record<string, string> = {
  tour: "درخواست تور",
  hotel: "رزرو هتل",
  visa: "مشاوره ویزا",
  general: "عمومی",
  flight_query: "استعلام پرواز",
  hotel_query: "استعلام هتل",
  tour_custom: "تور سفارشی",
  price_alert: "هشدار قیمت",
  consult: "مشاوره",
}

function normalizeStatus(s: any): LeadStatus {
  const v = String(s ?? "NEW").toLowerCase()
  return (["new", "contacted", "converted", "closed"] as const).includes(v as LeadStatus) ? (v as LeadStatus) : "new"
}

/** notes خام → یادداشت‌های پیگیری + payload + payment (آبجکت، dedupeKey را حفظ می‌کند) */
function parseNotes(raw: any): { notes: LeadNote[]; payload: Record<string, any>; payment: LeadPayment | null } {
  let obj: any = raw
  if (typeof raw === "string") { try { obj = JSON.parse(raw) } catch { obj = null } }
  if (Array.isArray(obj)) return { notes: obj, payload: {}, payment: null }
  if (obj && typeof obj === "object") {
    const notes = Array.isArray(obj.followups) ? obj.followups : Array.isArray(obj.notes) ? obj.notes : []
    const payload = obj.payload && typeof obj.payload === "object" ? obj.payload : {}
    const payment = obj.payment && typeof obj.payment === "object" && obj.payment.gatewayUrl ? obj.payment : null
    return { notes, payload, payment }
  }
  return { notes: [], payload: {}, payment: null }
}

function payloadSubject(type: string, p: Record<string, any>): string {
  if (type === "flight_query" && (p.origin || p.destination)) return `${p.origin ?? "—"} ← ${p.destination ?? "—"}`
  if (type === "hotel_query" && p.hotelName) return String(p.hotelName)
  return ""
}

/** نگاشت رکورد API (مدل Prisma Lead) → مدل UI */
function toRecord(l: any): LeadRecord {
  const { notes, payload, payment } = parseNotes(l.notes)
  const type = String(l.leadType || l.type || "general").toLowerCase()
  return {
    id: l.id,
    name: l.customerName || l.name || "بدون نام",
    mobile: l.phone || l.mobile || "",
    email: l.email || undefined,
    type,
    subject: l.subject || (l.message ? String(l.message).slice(0, 60) : "") || payloadSubject(type, payload) || "درخواست",
    message: l.message || "",
    source: l.source || "—",
    status: normalizeStatus(l.status),
    notes,
    payload,
    payment,
    preferredDate: l.preferredDate ? new Date(l.preferredDate).toLocaleDateString("fa-IR") : undefined,
    passengerCount: typeof l.passengerCount === "number" ? l.passengerCount : undefined,
    relatedTourId: l.relatedTourId || undefined,
    relatedHotelId: l.relatedHotelId || undefined,
    createdAt: l.createdAt ? new Date(l.createdAt).toLocaleString("fa-IR") : "—",
  }
}

export async function listLeads(): Promise<LeadRecord[]> {
  const r = await api.get("/admin/leads", { params: { page: 1, limit: 100 } })
  return (r.data?.data ?? []).map(toRecord)
}

export async function getLead(id: string): Promise<LeadRecord | null> {
  try {
    const r = await api.get(`/admin/leads/${id}`)
    return toRecord(r.data?.data ?? r.data)
  } catch (e: any) {
    if (e?.response?.status === 404) return null
    throw e
  }
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<void> {
  await api.patch(`/admin/leads/${id}`, { status: status.toUpperCase() })
}

/** یادداشت پیگیری را در followups[] ادغام می‌کند — payload و dedupeKey دست‌نخورده می‌مانند */
export async function addLeadNote(id: string, text: string): Promise<void> {
  const r = await api.get(`/admin/leads/${id}`)
  const raw = r.data?.data ?? r.data
  const note: LeadNote = { id: `n-${Date.now()}`, text, author: "مدیر", createdAt: new Date().toLocaleString("fa-IR") }
  let obj: any = raw?.notes
  if (typeof obj === "string") { try { obj = JSON.parse(obj) } catch { obj = null } }
  let next: any
  if (Array.isArray(obj)) {
    next = [...obj, note]
  } else if (obj && typeof obj === "object") {
    next = { ...obj, followups: [...(Array.isArray(obj.followups) ? obj.followups : []), note] }
  } else {
    next = { followups: [note] }
  }
  await api.patch(`/admin/leads/${id}`, { notes: next })
}

/** حلقه پول: ساخت سفارش + لینک پرداخت از لید (مبلغ به تومان) */
export async function createLeadPaymentLink(id: string, amountToman: number, description?: string): Promise<LeadPayment> {
  const r = await api.post(`/admin/leads/${id}/payment-link`, { amountToman, description })
  return r.data?.data
}

export async function deleteLead(id: string): Promise<void> {
  await api.delete(`/admin/leads/${id}`)
}
