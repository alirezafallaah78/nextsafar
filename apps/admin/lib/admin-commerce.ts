import api from "./api"

export type OrderStatus = "DRAFT"|"PENDING_PAYMENT"|"PAID"|"BOOKING_REQUESTED"|"ISSUED"|"FAILED"|"NEEDS_REVIEW"|"CANCELLED"|"REFUND_REQUESTED"|"REFUNDED"
export type PaymentStatus = "INITIATED"|"PENDING_GATEWAY"|"SUCCESSFUL"|"FAILED"|"EXPIRED"|"REVERSED"|"RECONCILIATION_NEEDED"|"CANCELLED"

export const ORDER_FA: Record<string,string> = {
  DRAFT:"پیش‌نویس", PENDING_PAYMENT:"در انتظار پرداخت", PAID:"پرداخت شده", BOOKING_REQUESTED:"درخواست رزرو",
  ISSUED:"صادر شده", FAILED:"ناموفق", NEEDS_REVIEW:"نیازمند بررسی", CANCELLED:"لغو شده",
  REFUND_REQUESTED:"درخواست استرداد", REFUNDED:"مسترد شده",
}
export const PAY_FA: Record<string,string> = {
  INITIATED:"آغاز شده", PENDING_GATEWAY:"در درگاه", SUCCESSFUL:"موفق", FAILED:"ناموفق",
  EXPIRED:"منقضی", REVERSED:"برگشت خورده", RECONCILIATION_NEEDED:"نیازمند تطبیق", CANCELLED:"لغو شده",
}
export const ORDER_TONE: Record<string,string> = {
  PAID:"bg-emerald-500/10 text-emerald-600", ISSUED:"bg-emerald-500/10 text-emerald-600",
  PENDING_PAYMENT:"bg-amber-500/10 text-amber-600", DRAFT:"bg-muted text-muted-foreground",
  FAILED:"bg-red-500/10 text-red-600", CANCELLED:"bg-red-500/10 text-red-600",
  NEEDS_REVIEW:"bg-amber-500/10 text-amber-600", BOOKING_REQUESTED:"bg-primary/10 text-primary",
}
export const PAY_TONE: Record<string,string> = {
  SUCCESSFUL:"bg-emerald-500/10 text-emerald-600", PENDING_GATEWAY:"bg-amber-500/10 text-amber-600",
  INITIATED:"bg-muted text-muted-foreground", FAILED:"bg-red-500/10 text-red-600", CANCELLED:"bg-red-500/10 text-red-600",
}

export interface AdminOrder {
  id: string; orderNumber: string; status: OrderStatus; totalAmount: number; finalAmount: number; currency: string;
  createdAt: string; source?: string; notes?: string;
  user?: { id: string; firstName?: string; lastName?: string; mobile?: string; email?: string };
  items: { id: string; itemType: string; itemName: string; quantity: number; unitPrice: number; totalPrice: number }[];
  payments: { id: string; amount: number; currency: string; status: PaymentStatus; gatewayRefId?: string; paidAt?: string }[];
}
export interface AdminPayment {
  id: string; amount: number; currency: string; status: PaymentStatus; gatewayName?: string;
  gatewayRefId?: string; gatewayTrackId?: string; gatewayMessage?: string; paidAt?: string; createdAt: string;
  order?: { id: string; orderNumber: string; currency: string; user?: { mobile?: string; email?: string; firstName?: string; lastName?: string } };
}

export const fetchOrders = (p: { page?: number; status?: string; q?: string } = {}) =>
  api.get("admin/commerce/orders", { params: { page: p.page ?? 1, limit: 25, ...(p.status ? { status: p.status } : {}), ...(p.q ? { q: p.q } : {}) } })
     .then(r => r.data as { success: boolean; data: AdminOrder[]; meta: { total: number } })
export const fetchOrder = (id: string) => api.get(`admin/commerce/orders/${id}`).then(r => r.data.data)
export const setOrderStatus = (id: string, status: string, reason?: string) => api.patch(`admin/commerce/orders/${id}/status`, { status, reason }).then(r => r.data)
export const fetchPayments = (p: { page?: number; status?: string } = {}) =>
  api.get("admin/commerce/payments", { params: { page: p.page ?? 1, limit: 25, ...(p.status ? { status: p.status } : {}) } })
     .then(r => r.data as { success: boolean; data: AdminPayment[]; meta: { total: number } })
