/* ═══ ماژول اطلاع‌رسانی‌ها — SMS/Email/Internal ═══ */

export type NotificationChannel = "sms" | "email" | "internal" | "whatsapp"
export type NotificationEvent =
  | "order_created"
  | "payment_success"
  | "payment_failed"
  | "refund_requested"
  | "refund_approved"
  | "lead_received"
  | "visa_status_changed"
  | "visa_document_missing"
  | "trip_reminder"
  | "admin_login"
export type NotificationStatus = "sent" | "failed" | "pending" | "queued"

export interface NotificationRecord {
  id: string
  channel: NotificationChannel
  event: NotificationEvent
  recipient: { name: string; contact: string }
  title: string
  body: string
  status: NotificationStatus
  read: boolean
  sentAt: string
  relatedId?: string
  relatedType?: "order" | "lead" | "visa"
}

export interface NotificationTemplate {
  id: string
  event: NotificationEvent
  channel: NotificationChannel
  subject: string
  body: string
  active: boolean
}

const KEY = "nextsafar_admin_notifications_v1"
const TEMPLATES_KEY = "nextsafar_admin_notification_templates_v1"

export const channelMap: Record<NotificationChannel, { label: string; icon: string }> = {
  sms: { label: "پیامک", icon: "📱" },
  email: { label: "ایمیل", icon: "✉️" },
  internal: { label: "داخلی", icon: "🔔" },
  whatsapp: { label: "واتساپ", icon: "💬" },
}

export const eventMap: Record<NotificationEvent, string> = {
  order_created: "ثبت سفارش",
  payment_success: "پرداخت موفق",
  payment_failed: "پرداخت ناموفق",
  refund_requested: "درخواست استرداد",
  refund_approved: "تأیید استرداد",
  lead_received: "درخواست جدید",
  visa_status_changed: "تغییر وضعیت ویزا",
  visa_document_missing: "نقص مدرک ویزا",
  trip_reminder: "یادآوری سفر",
  admin_login: "ورود ادمین",
}

export const statusMap: Record<NotificationStatus, { label: string; variant: "success" | "destructive" | "outline" | "secondary" }> = {
  sent: { label: "ارسال شده", variant: "success" },
  failed: { label: "ناموفق", variant: "destructive" },
  pending: { label: "در انتظار", variant: "outline" },
  queued: { label: "در صف", variant: "secondary" },
}

function seed(): any[] { return [] }

function seedTemplates(): any[] { return [] }

function read(): NotificationRecord[] {
  if (typeof window === "undefined") return seed()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) {
      localStorage.setItem(KEY, JSON.stringify(seed()))
      return seed()
    }
    const p = JSON.parse(raw)
    return Array.isArray(p) ? p : seed()
  } catch {
    return seed()
  }
}

function write(list: NotificationRecord[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(KEY, JSON.stringify(list))
}

function readTemplates(): NotificationTemplate[] {
  if (typeof window === "undefined") return seedTemplates()
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY)
    if (!raw) {
      localStorage.setItem(TEMPLATES_KEY, JSON.stringify(seedTemplates()))
      return seedTemplates()
    }
    const p = JSON.parse(raw)
    return Array.isArray(p) ? p : seedTemplates()
  } catch {
    return seedTemplates()
  }
}

function writeTemplates(list: NotificationTemplate[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(list))
}

export const listNotifications = () => read()
export const listTemplates = () => readTemplates()

export function markAsRead(id: string): void {
  write(read().map((n) => (n.id === id ? { ...n, read: true } : n)))
}

export function markAllAsRead(): void {
  write(read().map((n) => ({ ...n, read: true })))
}

export function toggleTemplate(id: string): void {
  writeTemplates(readTemplates().map((t) => (t.id === id ? { ...t, active: !t.active } : t)))
}

export function sendTestNotification(templateId: string): NotificationRecord {
  const tpl = readTemplates().find((t) => t.id === templateId)
  if (!tpl) throw new Error("Template not found")
  const test: NotificationRecord = {
    id: `n-test-${Date.now()}`,
    channel: tpl.channel,
    event: tpl.event,
    recipient: { name: "تست", contact: tpl.channel === "sms" ? "09120000000" : "test@example.com" },
    title: `[تست] ${tpl.subject}`,
    body: tpl.body,
    status: "sent",
    read: false,
    sentAt: new Date().toLocaleString("fa-IR"),
  }
  write([test, ...read()])
  return test
}
