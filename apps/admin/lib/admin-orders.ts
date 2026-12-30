/* ═══ لایه داده واقعی سفارش/پرداخت/استرداد — متصل به Node.js Core ═══ */
import { api } from "./api"

export type OrderStatus = "pending" | "confirmed" | "processing" | "completed" | "cancelled" | "refunded"
export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded"
export type PaymentState = "success" | "failed" | "pending" | "refunded"
export type RefundStatus = "requested" | "approved" | "rejected" | "completed"

export interface OrderPassenger { name: string; type: "adult" | "child" | "infant"; price: number }
export interface OrderRecord {
  id: string; orderNumber?: string
  customer: { name: string; mobile: string }
  tourTitle: string; tourId?: string; departureDate: string
  passengers: OrderPassenger[]
  totalAmount: number; paidAmount: number; discount: number
  status: OrderStatus; paymentStatus: PaymentStatus; createdAt: string; currency?: string
}
export interface PaymentRecord { id: string; orderId: string; amount: number; gateway: "zarinpal" | "mock"; status: PaymentState; trackingCode: string; createdAt: string }
export interface RefundRecord { id: string; orderId: string; amount: number; reason: string; status: RefundStatus; createdAt: string }

type Variant = "outline" | "info" | "secondary" | "success" | "destructive"
export const orderStatusMap: Record<OrderStatus, { label: string; variant: Variant }> = {
  pending:    { label: "در انتظار پرداخت", variant: "outline" },
  confirmed:  { label: "پرداخت شده",       variant: "info" },
  processing: { label: "در حال انجام",     variant: "secondary" },
  completed:  { label: "انجام شده",        variant: "success" },
  cancelled:  { label: "لغو / ناموفق",     variant: "destructive" },
  refunded:   { label: "مسترد شده",        variant: "secondary" },
}
export const paymentStatusMap: Record<PaymentStatus, { label: string; variant: Variant }> = {
  unpaid:   { label: "پرداخت نشده", variant: "outline" },
  partial:  { label: "پرداخت جزئی", variant: "info" },
  paid:     { label: "پرداخت کامل", variant: "success" },
  refunded: { label: "مسترد شده",   variant: "secondary" },
}
export const paymentStateMap: Record<PaymentState, { label: string; variant: Variant }> = {
  success:  { label: "موفق",        variant: "success" },
  failed:   { label: "ناموفق",      variant: "destructive" },
  pending:  { label: "در انتظار",   variant: "outline" },
  refunded: { label: "برگشت خورده", variant: "secondary" },
}
export const refundStatusMap: Record<RefundStatus, { label: string; variant: Variant }> = {
  requested: { label: "درخواست شده", variant: "outline" },
  approved:  { label: "تأیید شده",   variant: "info" },
  rejected:  { label: "رد شده",      variant: "destructive" },
  completed: { label: "انجام شده",   variant: "success" },
}

/* ─── کش درون‌حافظه (جایگزین localStorage) ─── */
let _orders: OrderRecord[] = []
let _payments: PaymentRecord[] = []
let _refunds: RefundRecord[] = []
const _detail: Record<string, { payments: PaymentRecord[]; refunds: RefundRecord[] }> = {}

const faDate = (v: any) => (v ? new Date(v).toLocaleString("fa-IR") : "—")
/* تبدیل مبلغ به ریال (درگاه ممکن است تومان باشد) */
const toIRR = (amount: any, cur?: string) => { const n = Number(amount) || 0; return String(cur || "IRR").toUpperCase() === "IRT" ? n * 10 : n }

const ORDER_IN: Record<string, OrderStatus> = {
  DRAFT: "pending", PENDING_PAYMENT: "pending", PAID: "confirmed",
  BOOKING_REQUESTED: "processing", NEEDS_REVIEW: "processing", REFUND_REQUESTED: "processing",
  ISSUED: "completed", FAILED: "cancelled", CANCELLED: "cancelled", REFUNDED: "refunded",
}
const ORDER_OUT: Record<OrderStatus, string> = {
  pending: "PENDING_PAYMENT", confirmed: "PAID", processing: "BOOKING_REQUESTED",
  completed: "ISSUED", cancelled: "CANCELLED", refunded: "REFUNDED",
}
const PAY_IN: Record<string, PaymentState> = {
  SUCCESSFUL: "success", FAILED: "failed", EXPIRED: "failed", CANCELLED: "failed",
  INITIATED: "pending", PENDING_GATEWAY: "pending", RECONCILIATION_NEEDED: "pending", REVERSED: "refunded",
}
const REFUND_IN: Record<string, RefundStatus> = {
  SUBMITTED: "requested", REVIEWING: "requested", APPROVED: "approved", REFUNDING: "approved",
  REJECTED: "rejected", CANCELLED: "rejected", REFUNDED: "completed",
}

function toPayment(p: any): PaymentRecord {
  return {
    id: p.id, orderId: p.orderId,
    amount: toIRR(p.amount, p.currency),
    gateway: String(p.gatewayName || "").toUpperCase() === "ZARINPAL" ? "zarinpal" : "mock",
    status: PAY_IN[String(p.status)] ?? "pending",
    trackingCode: p.gatewayRefId || p.gatewayTrackId || "—",
    createdAt: faDate(p.createdAt),
  }
}
function toRefund(r: any): RefundRecord {
  return { id: r.id, orderId: r.orderId, amount: toIRR(r.amount, r.currency), reason: r.reason || "—", status: REFUND_IN[String(r.status)] ?? "requested", createdAt: faDate(r.createdAt) }
}
function toOrder(o: any): OrderRecord {
  const cur = o.currency || "IRR"
  const pays = o.payments ?? []
  const paid = pays.filter((p: any) => p.status === "SUCCESSFUL").reduce((s: number, p: any) => s + toIRR(p.amount, p.currency), 0)
  const total = Number(o.finalAmount ?? o.totalAmount ?? 0)
  const refunded = o.status === "REFUNDED" || (o.refunds ?? []).some((r: any) => r.status === "REFUNDED")
  const paymentStatus: PaymentStatus = refunded ? "refunded" : total > 0 && paid >= total ? "paid" : paid > 0 ? "partial" : "unpaid"
  return {
    id: o.id, orderNumber: o.orderNumber,
    customer: { name: [o.user?.firstName, o.user?.lastName].filter(Boolean).join(" ") || o.user?.mobile || "—", mobile: o.user?.mobile || "" },
    tourTitle: o.items?.[0]?.itemName ?? "—", tourId: o.items?.[0]?.itemId,
    departureDate: "—",
    passengers: (o.passengers ?? []).map((p: any) => ({ name: [p.firstName, p.lastName].filter(Boolean).join(" "), type: "adult" as const, price: 0 })),
    totalAmount: total, paidAmount: paid, discount: Number(o.discountAmount || 0),
    status: ORDER_IN[String(o.status)] ?? "pending", paymentStatus,
    createdAt: faDate(o.createdAt), currency: cur,
  }
}

/* ─── لودرها (async) ─── */
export async function fetchOrders(): Promise<OrderRecord[]> {
  const r = await api.get("/admin/orders", { params: { page: 1, limit: 100 } })
  _orders = (r.data?.data ?? []).map(toOrder)
  return _orders
}
export async function fetchPayments(): Promise<PaymentRecord[]> {
  const r = await api.get("/admin/payments", { params: { page: 1, limit: 100 } })
  _payments = (r.data?.data ?? []).map(toPayment)
  return _payments
}
export async function fetchRefunds(): Promise<RefundRecord[]> {
  const r = await api.get("/admin/refunds", { params: { page: 1, limit: 100 } })
  _refunds = (r.data?.data ?? []).map(toRefund)
  return _refunds
}
export async function fetchOrder(id: string): Promise<OrderRecord | null> {
  try {
    const r = await api.get(`/admin/orders/${id}`)
    const raw = r.data?.data
    if (!raw) return null
    const rec = toOrder(raw)
    _detail[id] = { payments: (raw.payments ?? []).map(toPayment), refunds: (raw.refunds ?? []).map(toRefund) }
    const i = _orders.findIndex((o) => o.id === id)
    if (i >= 0) _orders[i] = rec; else _orders = [rec, ..._orders]
    return rec
  } catch (e: any) {
    if (e?.response?.status === 404) return null
    throw e
  }
}

/* ─── خواندن هم‌زمان از کش ─── */
export const listOrders = () => _orders
export const listPayments = () => _payments
export const listRefunds = () => _refunds
export const getOrder = (id: string) => _orders.find((o) => o.id === id) || null
export const paymentsOf = (orderId: string) => _detail[orderId]?.payments ?? _payments.filter((p) => p.orderId === orderId)
export const refundsOf = (orderId: string) => _detail[orderId]?.refunds ?? _refunds.filter((r) => r.orderId === orderId)

/* ─── عملیات واقعی ─── */
export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await api.patch(`/admin/orders/${id}`, { status: ORDER_OUT[status], reason: "admin panel" })
  await fetchOrder(id)
}
export async function deleteOrder(id: string): Promise<void> {
  await api.delete(`/admin/orders/${id}`)
  _orders = _orders.filter((o) => o.id !== id); delete _detail[id]
}
export async function deletePayment(id: string): Promise<void> {
  await api.delete(`/admin/payments/${id}`)
  _payments = _payments.filter((p) => p.id !== id)
}
export async function deleteRefund(id: string): Promise<void> {
  await api.delete(`/admin/refunds/${id}`)
  _refunds = _refunds.filter((r) => r.id !== id)
}
export async function approveRefund(id: string): Promise<void> { await api.patch(`/admin/refunds/${id}`, { action: "approve" }) }
export async function rejectRefund(id: string): Promise<void> { await api.patch(`/admin/refunds/${id}`, { action: "reject" }) }
export async function completeRefund(id: string): Promise<void> { await api.patch(`/admin/refunds/${id}`, { action: "complete" }) }

export async function createOrder(data: Omit<OrderRecord, "id" | "createdAt">): Promise<OrderRecord> {
  const r = await api.post("/admin/orders", {
    customer: data.customer, tourTitle: data.tourTitle, tourId: data.tourId,
    totalAmount: data.totalAmount, discount: data.discount, passengers: data.passengers,
  })
  const rec = toOrder(r.data?.data)
  _orders = [rec, ..._orders]
  return rec
}
