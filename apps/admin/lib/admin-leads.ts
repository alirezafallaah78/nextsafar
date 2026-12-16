/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from "./api"

export type LeadStatus = "new" | "contacted" | "converted" | "closed"

export interface LeadNote { id: string; text: string; author: string; createdAt: string }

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
}

function normalizeStatus(s: any): LeadStatus {
  const v = String(s ?? "NEW").toLowerCase()
  return (["new", "contacted", "converted", "closed"] as const).includes(v as LeadStatus) ? (v as LeadStatus) : "new"
}

/** نگاشت رکورد API (مدل Prisma Lead) → مدل UI */
function toRecord(l: any): LeadRecord {
  let notes: LeadNote[] = []
  if (Array.isArray(l.notes)) notes = l.notes
  else if (typeof l.notes === "string") { try { const p = JSON.parse(l.notes); if (Array.isArray(p)) notes = p } catch {} }
  return {
    id: l.id,
    name: l.customerName || l.name || "بدون نام",
    mobile: l.phone || l.mobile || "",
    email: l.email || undefined,
    type: String(l.leadType || l.type || "general").toLowerCase(),
    subject: l.subject || (l.message ? String(l.message).slice(0, 60) : "درخواست"),
    message: l.message || "",
    source: l.source || "—",
    status: normalizeStatus(l.status),
    notes,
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

export async function addLeadNote(id: string, text: string): Promise<void> {
  const lead = await getLead(id)
  const note: LeadNote = { id: `n-${Date.now()}`, text, author: "مدیر", createdAt: new Date().toLocaleString("fa-IR") }
  await api.patch(`/admin/leads/${id}`, { notes: [...(lead?.notes ?? []), note] })
}
