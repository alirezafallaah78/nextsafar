import api from "./api"

/* ═══ تایپ‌ها — مطابق خروجی بک‌اند فاز B ═══ */
export type TourCurrency = "IRR" | "USD" | "EUR" | "AED" | "TRY" | "GBP"
export type TourStatus = "DRAFT" | "READY" | "PUBLISHED" | "SELLING" | "SOLD_OUT" | "EXPIRED" | "CANCELLED" | "INACTIVE"
export type RateType = "DOUBLE" | "SINGLE" | "EXTRA_BED" | "CHILD_NO_BED" | "INFANT"

export const currencyLabels: Record<TourCurrency, string> = {
  IRR: "ریال", USD: "دلار", EUR: "یورو", AED: "درهم", TRY: "لیر", GBP: "پوند",
}

export const tourStatusMap: Record<TourStatus, { label: string; variant: "success" | "secondary" | "outline" | "warning" | "info" }> = {
  DRAFT:     { label: "پیش‌نویس",      variant: "outline" },
  READY:     { label: "آماده انتشار",  variant: "info" },
  PUBLISHED: { label: "منتشر شده",     variant: "success" },
  SELLING:   { label: "در حال فروش",   variant: "success" },
  SOLD_OUT:  { label: "تکمیل ظرفیت",   variant: "warning" },
  EXPIRED:   { label: "منقضی",         variant: "secondary" },
  CANCELLED: { label: "لغو شده",       variant: "secondary" },
  INACTIVE:  { label: "غیرفعال",       variant: "secondary" },
}

export interface TourRates {
  doublePrice: number; singlePrice: number; extraBedPrice: number; childNoBedPrice: number; infantPrice: number
}
export interface TourHotelPriceRow extends TourRates { id: string; relationId: string; currency: TourCurrency }
export interface TourHotelCard {
  id: string; slug: string; name: string; nameEn?: string | null
  city?: string | null; country?: string | null
  stars?: number | null; rating?: number | null; reviewsCount?: number | null
  featuredImage?: string | null; galleryImages?: unknown; shortDescription?: string | null; publishStatus?: string
}
export interface TourHotelRelation {
  id: string; hotelId: string; nights: number; priority: number; relationType: string; notes?: string | null
  hotel: TourHotelCard; prices: TourHotelPriceRow[]
}
export interface TourDateAdjustment { id: string; tourDateId: string; relationId: string; currency: TourCurrency; rateType: RateType; delta: number }
export interface TourDateRow {
  id: string; startDate: string; endDate: string
  totalCapacity: number; remainingCapacity: number
  adultPrice: number; childPrice: number; infantPrice: number; singlePrice?: number | null
  status: string; computedPrices: Record<string, Record<string, number>>
  adjustments?: TourDateAdjustment[]
}
export interface TourCategoryRef { id: string; name: string; slug: string }
export interface TourDestinationRef { id: string; name: string; slug: string; parent?: { id: string; name: string; slug: string } | null }

export interface AdminTourListItem {
  places?: AdminTourPlace[]
  hotelPackages?: AdminTourPackage[]
  tourKind?: "SINGLE" | "COMBINED" | "CRUISE"
  placeCount?: number | null
  id: string; title: string; slug: string
  description?: string | null; shortDescription?: string | null
  status: TourStatus; durationDays?: number | null; durationNights?: number | null; transportType?: string | null
  primaryCurrency: TourCurrency; secondaryCurrency?: TourCurrency | null
  discounts: Record<string, number>; images?: unknown
  createdAt: string; updatedAt: string
  category?: TourCategoryRef | null
  destination?: TourDestinationRef | null
  dates: TourDateRow[]
  hotelRelations: TourHotelRelation[]
  _count?: { dates: number; hotelRelations: number }
}

/* ═══ Payload ساخت/ویرایش (برای ویزارد فاز D) ═══ */
export interface TourHotelInput {
  hotelId: string; nights?: number; priority?: number
  prices: Partial<Record<TourCurrency, Partial<TourRates>>>
}
export interface TourDateInput {
  startDate: string; endDate: string; totalCapacity: number; remainingCapacity?: number; status?: string
  adjustments?: { hotelId?: string; packageIndex?: number; currency: TourCurrency; rateType: RateType; delta: number }[]
}
export interface TourPayload {
  places?: TourPlaceInput[]
  packages?: TourPackageInput[]
  tourKind?: "SINGLE" | "COMBINED" | "CRUISE"
  placeCount?: number | null
  title: string; slug: string
  description?: string; shortDescription?: string
  categoryId?: string | null; destinationId?: string | null
  status?: TourStatus; durationDays?: number; durationNights?: number; transportType?: string
  images?: unknown
  primaryCurrency?: TourCurrency; secondaryCurrency?: TourCurrency | null
  discounts?: Record<string, number>
  hotels?: TourHotelInput[]
  dates?: TourDateInput[]
  itineraries?: { dayNumber: number; title: string; description?: string; order?: number }[]
  services?: { name: string; description?: string; isIncluded?: boolean }[]
}

/* ═══ API ═══ */
export async function listToursApi(params: { search?: string; status?: string; page?: number; limit?: number } = {}) {
  const res = await api.get("/admin/tours", {
    params: { limit: 100, ...params, search: params.search || undefined, status: params.status && params.status !== "all" ? params.status : undefined },
  })
  return (res.data?.data ?? []) as AdminTourListItem[]
}
export async function getTourApi(id: string) {
  const res = await api.get(`/admin/tours/${id}`)
  return res.data?.data as AdminTourListItem & { itineraries: any[]; services: any[] }
}
export async function createTourApi(payload: TourPayload) {
  const res = await api.post("/admin/tours", payload)
  return res.data?.data
}
export async function updateTourApi(id: string, payload: TourPayload) {
  const res = await api.patch(`/admin/tours/${id}`, payload)
  return res.data?.data
}
export async function deleteTourApi(id: string) {
  await api.delete(`/admin/tours/${id}`)
}
export async function changeTourStatusApi(id: string, status: TourStatus) {
  const res = await api.patch(`/admin/tours/${id}/status`, { status })
  return res.data?.data
}

export function apiError(e: any): string {
  const m = e?.response?.data?.message
  return Array.isArray(m) ? m.join("، ") : m || "خطا در ارتباط با سرور"
}
/* ── تور ترکیبی ── */
export interface TourPlaceInput { destinationId?: string; nights?: number; label?: string }
export interface TourPackageInput {
  priority?: number; label?: string
  prices: Partial<Record<TourCurrency, Partial<TourRates>>>
  items: { placeIndex: number; hotelId: string }[]
}
export interface AdminTourPlace {
  id: string; index: number; nights: number; label?: string | null
  destinationId?: string | null
  destination?: { id: string; name: string; slug: string; parent?: { id: string; name: string; slug: string } | null } | null
}
export interface AdminTourPackage {
  id: string; priority: number; label?: string | null
  prices: TourHotelPriceRow[]
  items: { id: string; placeId: string; hotelId: string; hotel: TourHotelCard; place?: AdminTourPlace }[]
}
