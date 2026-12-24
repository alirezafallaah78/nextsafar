/* ═══ ماژول کدهای تخفیف ═══ */

export type CouponType = "percent" | "fixed"
export type CouponStatus = "active" | "expired" | "inactive"

export interface CouponRecord {
  id: string
  code: string
  type: CouponType
  value: number              // درصد یا مبلغ ثابت
  minOrderAmount: number     // حداقل مبلغ سفارش
  maxDiscount: number        // سقف تخفیف (برای درصدی)
  usageLimit: number         // تعداد کل قابل استفاده
  usedCount: number          // تعداد استفاده شده
  perUserLimit: number       // محدودیت هر کاربر
  validTours: string[]       // لیست tour_id های مجاز
  startsAt: string           // تاریخ شروع (شمسی)
  expiresAt: string          // تاریخ انقضا (شمسی)
  status: CouponStatus
  description?: string
  createdAt: string
}

const KEY = "nextsafar_admin_coupons_v1"

export const couponStatusMap: Record<CouponStatus, { label: string; variant: "success" | "destructive" | "secondary" }> = {
  active: { label: "فعال", variant: "success" },
  expired: { label: "منقضی", variant: "destructive" },
  inactive: { label: "غیرفعال", variant: "secondary" },
}

export const couponTypeMap: Record<CouponType, string> = {
  percent: "درصدی",
  fixed: "مبلغ ثابت",
}

function seed(): any[] { return [] }

function read(): CouponRecord[] {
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

function write(list: CouponRecord[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(KEY, JSON.stringify(list))
}

export const listCoupons = () => read()
export const getCoupon = (id: string) => read().find((c) => c.id === id) || null

export function createCoupon(data: Omit<CouponRecord, "id" | "usedCount" | "createdAt">): CouponRecord {
  const record: CouponRecord = {
    ...data,
    id: `cpn-${Date.now()}`,
    usedCount: 0,
    createdAt: new Date().toLocaleDateString("fa-IR"),
  }
  write([record, ...read()])
  return record
}

export function updateCoupon(id: string, data: Omit<CouponRecord, "id" | "createdAt">): void {
  write(read().map((c) => (c.id === id ? { ...c, ...data } : c)))
}

export function deleteCoupon(id: string): void {
  write(read().filter((c) => c.id !== id))
}

export function toggleCouponStatus(id: string): void {
  write(
    read().map((c) =>
      c.id === id
        ? { ...c, status: c.status === "active" ? "inactive" : "active" }
        : c
    )
  )
}
