/* ═══ ماژول لاگ — Audit Trail حرفه‌ای ═══ */

export type OperationAction = "create" | "update" | "delete" | "login" | "logout" | "export" | "import" | "sync" | "status_change"
export type OperationEntity = "tour" | "hotel" | "order" | "payment" | "refund" | "lead" | "user" | "coupon" | "visa_case" | "notification" | "settings"
export type LogLevel = "info" | "warning" | "error" | "critical"

export interface OperationLog {
  id: string
  userId: string
  userName: string
  action: OperationAction
  entity: OperationEntity
  entityId?: string
  entityLabel?: string
  description: string
  metadata?: Record<string, any>
  ipAddress?: string
  userAgent?: string
  createdAt: string
}

export interface AdminLoginLog {
  id: string
  userId: string
  userName: string
  mobile: string
  role: string
  ipAddress: string
  userAgent: string
  location?: string
  status: "success" | "failed"
  failedReason?: string
  createdAt: string
}

const OPS_KEY = "nextsafar_admin_operation_logs_v1"
const LOGIN_KEY = "nextsafar_admin_login_logs_v1"

export const actionMap: Record<OperationAction, { label: string; icon: string; color: string }> = {
  create: { label: "ایجاد", icon: "➕", color: "bg-success/10 text-success" },
  update: { label: "بروزرسانی", icon: "✏️", color: "bg-primary/10 text-primary" },
  delete: { label: "حذف", icon: "🗑️", color: "bg-danger/10 text-danger" },
  login: { label: "ورود", icon: "🔑", color: "bg-primary/10 text-primary" },
  logout: { label: "خروج", icon: "🚪", color: "bg-muted text-muted-foreground" },
  export: { label: "خروجی", icon: "📤", color: "bg-info/10 text-info" },
  import: { label: "ورود داده", icon: "📥", color: "bg-info/10 text-info" },
  sync: { label: "همگام‌سازی", icon: "🔄", color: "bg-warning/10 text-warning" },
  status_change: { label: "تغییر وضعیت", icon: "🔁", color: "bg-warning/10 text-warning" },
}

export const entityMap: Record<OperationEntity, string> = {
  tour: "تور",
  hotel: "هتل",
  order: "سفارش",
  payment: "پرداخت",
  refund: "استرداد",
  lead: "درخواست",
  user: "کاربر",
  coupon: "کد تخفیف",
  visa_case: "پرونده ویزا",
  notification: "اعلان",
  settings: "تنظیمات",
}

export const logLevelMap: Record<LogLevel, { label: string; variant: "info" | "outline" | "destructive" | "success" }> = {
  info: { label: "عادی", variant: "info" },
  warning: { label: "هشدار", variant: "outline" },
  error: { label: "خطا", variant: "destructive" },
  critical: { label: "بحرانی", variant: "destructive" },
}

/* ═══ داده نمونه ═══ */
function seedOperationLogs(): OperationLog[] { return [] }

function seedLoginLogs(): AdminLoginLog[] { return [] }

/* ═══ خواندن و نوشتن ═══ */
function readOps(): OperationLog[] {
  if (typeof window === "undefined") return seedOperationLogs()
  try {
    const raw = localStorage.getItem(OPS_KEY)
    if (!raw) {
      localStorage.setItem(OPS_KEY, JSON.stringify(seedOperationLogs()))
      return seedOperationLogs()
    }
    const p = JSON.parse(raw)
    return Array.isArray(p) ? p : seedOperationLogs()
  } catch {
    return seedOperationLogs()
  }
}

function writeOps(list: OperationLog[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(OPS_KEY, JSON.stringify(list))
}

function readLogins(): AdminLoginLog[] {
  if (typeof window === "undefined") return seedLoginLogs()
  try {
    const raw = localStorage.getItem(LOGIN_KEY)
    if (!raw) {
      localStorage.setItem(LOGIN_KEY, JSON.stringify(seedLoginLogs()))
      return seedLoginLogs()
    }
    const p = JSON.parse(raw)
    return Array.isArray(p) ? p : seedLoginLogs()
  } catch {
    return seedLoginLogs()
  }
}

function writeLogins(list: AdminLoginLog[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(LOGIN_KEY, JSON.stringify(list))
}

/* ═══ API ═══ */
export const listOperationLogs = () => readOps()
export const listLoginLogs = () => readLogins()

/** ثبت لاگ عملیات (برای استفاده در صفحات CRUD) */
export function logOperation(data: Omit<OperationLog, "id" | "createdAt">): void {
  const record: OperationLog = {
    ...data,
    id: `op-${Date.now()}`,
    createdAt: new Date().toLocaleString("fa-IR"),
  }
  const list = readOps()
  list.unshift(record)
  // محدود کردن به ۱۰۰۰ لاگ اخیر
  writeOps(list.slice(0, 1000))
}

/** ثبت لاگ ورود ادمین */
export function logAdminLogin(data: Omit<AdminLoginLog, "id" | "createdAt">): void {
  const record: AdminLoginLog = {
    ...data,
    id: `lg-${Date.now()}`,
    createdAt: new Date().toLocaleString("fa-IR"),
  }
  const list = readLogins()
  list.unshift(record)
  writeLogins(list.slice(0, 500))
}

/** آمار سریع برای داشبورد */
export function getLogStats() {
  const ops = readOps()
  const logins = readLogins()
  const today = new Date().toLocaleDateString("fa-IR")

  return {
    totalOperations: ops.length,
    totalLogins: logins.length,
    failedLogins: logins.filter((l) => l.status === "failed").length,
    todayOperations: ops.filter((o) => o.createdAt.startsWith(today)).length,
    criticalOps: ops.filter((o) => o.action === "delete").length,
  }
}

export function faNum(n: number | string | null | undefined): string {
  const num = typeof n === "number" ? n : Number(n) || 0
  return Number.isFinite(num) ? num.toLocaleString("fa-IR") : "۰"
}
