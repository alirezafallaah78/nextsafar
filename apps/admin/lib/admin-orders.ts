/* ═══ مدل داده — مطابق سند مرجع: چرخه سفارش + پرداخت + استرداد ═══ */

export type OrderStatus = "pending" | "confirmed" | "processing" | "completed" | "cancelled"
export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded"
export type PaymentState = "success" | "failed" | "pending" | "refunded"
export type RefundStatus = "requested" | "approved" | "rejected" | "completed"

export interface OrderPassenger {
  name: string
  type: "adult" | "child" | "infant"
  price: number
}

export interface OrderRecord {
  id: string
  customer: { name: string; mobile: string }
  tourTitle: string
  tourId?: string
  departureDate: string
  passengers: OrderPassenger[]
  totalAmount: number
  paidAmount: number
  discount: number
  status: OrderStatus
  paymentStatus: PaymentStatus
  createdAt: string
}

export interface PaymentRecord {
  id: string
  orderId: string
  amount: number
  gateway: "zarinpal" | "mock"
  status: PaymentState
  trackingCode: string
  createdAt: string
}

export interface RefundRecord {
  id: string
  orderId: string
  amount: number
  reason: string
  status: RefundStatus
  createdAt: string
}

interface OrdersDB {
  orders: OrderRecord[]
  payments: PaymentRecord[]
  refunds: RefundRecord[]
}

const KEY = "nextsafar_admin_orders_v1"

/* ─── نگاشت وضعیت‌ها ─── */
export const orderStatusMap: Record<OrderStatus, { label: string; variant: "outline" | "info" | "secondary" | "success" | "destructive" }> = {
  pending: { label: "در انتظار پرداخت", variant: "outline" },
  confirmed: { label: "تأیید شده", variant: "info" },
  processing: { label: "در حال انجام", variant: "secondary" },
  completed: { label: "انجام شده", variant: "success" },
  cancelled: { label: "لغو شده", variant: "destructive" },
}

export const paymentStatusMap: Record<PaymentStatus, { label: string; variant: "outline" | "info" | "secondary" | "success" | "destructive" }> = {
  unpaid: { label: "پرداخت نشده", variant: "destructive" },
  partial: { label: "پرداخت جزئی", variant: "outline" },
  paid: { label: "پرداخت شده", variant: "success" },
  refunded: { label: "مسترد شده", variant: "secondary" },
}

export const paymentStateMap: Record<PaymentState, { label: string; variant: "outline" | "info" | "secondary" | "success" | "destructive" }> = {
  success: { label: "موفق", variant: "success" },
  failed: { label: "ناموفق", variant: "destructive" },
  pending: { label: "در انتظار", variant: "outline" },
  refunded: { label: "مسترد", variant: "secondary" },
}

export const refundStatusMap: Record<RefundStatus, { label: string; variant: "outline" | "info" | "secondary" | "success" | "destructive" }> = {
  requested: { label: "درخواست شده", variant: "outline" },
  approved: { label: "تأیید شده", variant: "info" },
  completed: { label: "انجام شده", variant: "success" },
  rejected: { label: "رد شده", variant: "destructive" },
}

/* ─── داده نمونه ─── */
function seed(): OrdersDB { return { orders: [], payments: [], refunds: [] } }

function read(): OrdersDB {
  if (typeof window === "undefined") return seed()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) {
      const s = seed()
      localStorage.setItem(KEY, JSON.stringify(s))
      return s
    }
    return JSON.parse(raw)
  } catch {
    return seed()
  }
}

function write(db: OrdersDB) {
  if (typeof window === "undefined") return
  localStorage.setItem(KEY, JSON.stringify(db))
}

/* ─── دسترسی‌ها ─── */
export const listOrders = () => read().orders
export const getOrder = (id: string) => read().orders.find((o) => o.id === id) || null
export const listPayments = () => read().payments
export const listRefunds = () => read().refunds
export const paymentsOf = (orderId: string) => read().payments.filter((p) => p.orderId === orderId)
export const refundsOf = (orderId: string) => read().refunds.filter((r) => r.orderId === orderId)

/* ─── عملیات ─── */
export function updateOrderStatus(id: string, status: OrderStatus): void {
  const db = read()
  db.orders = db.orders.map((o) => (o.id === id ? { ...o, status } : o))
  if (status === "cancelled") {
    db.orders = db.orders.map((o) => (o.id === id ? { ...o, paymentStatus: o.paidAmount > 0 ? "refunded" : "unpaid" } : o))
  }
  write(db)
}

export function approveRefund(id: string): void {
  const db = read()
  const refund = db.refunds.find((r) => r.id === id)
  if (!refund) return
  db.refunds = db.refunds.map((r) => (r.id === id ? { ...r, status: "approved" } : r))
  db.orders = db.orders.map((o) => (o.id === refund.orderId ? { ...o, paymentStatus: "refunded" } : o))
  db.payments = db.payments.map((p) => (p.orderId === refund.orderId && p.status === "success" ? { ...p, status: "refunded" } : p))
  write(db)
}

export function rejectRefund(id: string): void {
  const db = read()
  db.refunds = db.refunds.map((r) => (r.id === id ? { ...r, status: "rejected" } : r))
  write(db)
}

/* ─── ساخت سفارش از Lead (تبدیل درخواست به سفارش) ─── */
export function createOrder(data: Omit<OrderRecord, "id" | "createdAt">): OrderRecord {
  const db = read()
  const maxNum = db.orders.reduce((m, o) => {
    const n = parseInt(o.id.replace("ORD-", ""), 10)
    return Number.isNaN(n) ? m : Math.max(m, n)
  }, 1000)
  const record: OrderRecord = {
    ...data,
    id: `ORD-${maxNum + 1}`,
    createdAt: new Date().toLocaleString("fa-IR"),
  }
  db.orders = [record, ...db.orders]
  write(db)
  return record
}
