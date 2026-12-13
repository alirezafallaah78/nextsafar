import type { TourCurrency, TourStatus, RateType, TourPayload } from "./tours-api"
import { parseJalaliDate, formatJalaliDate, calcNights } from "./jalali"

export const CURRENCIES: { value: TourCurrency; label: string }[] = [
  { value: "IRR", label: "ریال" }, { value: "USD", label: "دلار" }, { value: "EUR", label: "یورو" },
  { value: "AED", label: "درهم" }, { value: "TRY", label: "لیر" }, { value: "GBP", label: "پوند" },
]
export const currencyLabel = (c: string) => CURRENCIES.find((x) => x.value === c)?.label ?? c

export interface FormRates { doublePrice: number; singlePrice: number; extraBedPrice: number; childNoBedPrice: number; infantPrice: number }
export const RATE_TYPES: { key: RateType; field: keyof FormRates; label: string }[] = [
  { key: "DOUBLE", field: "doublePrice", label: "دبل" },
  { key: "SINGLE", field: "singlePrice", label: "سینگل" },
  { key: "EXTRA_BED", field: "extraBedPrice", label: "تخت اضافه" },
  { key: "CHILD_NO_BED", field: "childNoBedPrice", label: "کودک بدون تخت" },
  { key: "INFANT", field: "infantPrice", label: "نوزاد" },
]
export const TRANSPORT_TYPES = ["هوایی", "زمینی", "ریلی", "دریایی", "ترکیبی"]
export const STATUS_OPTIONS: { value: TourStatus; label: string }[] = [
  { value: "DRAFT", label: "پیش‌نویس" }, { value: "READY", label: "آماده انتشار" },
  { value: "PUBLISHED", label: "منتشر شده" }, { value: "SELLING", label: "در حال فروش" },
  { value: "SOLD_OUT", label: "تکمیل ظرفیت" }, { value: "INACTIVE", label: "غیرفعال" },
]
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export type TourKind = "SINGLE" | "COMBINED" | "CRUISE"
export const TOUR_KINDS: { value: TourKind; label: string }[] = [
  { value: "SINGLE", label: "تور تکی" }, { value: "COMBINED", label: "تور ترکیبی" }, { value: "CRUISE", label: "کشتی کروز" },
]
export const PLACE_COUNTS = [2, 3, 4, 5, 6]
export const PLACE_NIGHTS = [2, 3, 4, 5, 6, 7]

export interface FormHotel {
  key: string; hotelId: string; name: string
  city?: string | null; country?: string | null; stars?: number | null; image?: string | null
  nights: number; prices: Partial<Record<TourCurrency, FormRates>>
}
export interface FormPlace { key: string; countryId: string; cityId: string; nights: number }
export interface FormSlot { hotelId: string; name: string; city?: string | null; country?: string | null; stars?: number | null; image?: string | null }
export interface FormPackage { key: string; label: string; slots: (FormSlot | null)[]; prices: Partial<Record<TourCurrency, FormRates>> }
export interface FormAdjustment { unitKey: string; currency: TourCurrency; rateType: RateType; delta: number }
export interface FormDate {
  key: string; startDate: string; endDate: string
  totalCapacity: number; remainingCapacity: number; status: string; adjustments: FormAdjustment[]
}
export interface TourFormV2 {
  title: string; slug: string
  tourKind: TourKind; placeCount: number
  countryId: string; cityId: string; categoryId: string
  transportType: string; status: TourStatus
  primaryCurrency: TourCurrency; secondaryCurrency: TourCurrency | ""
  shortDescription: string; description: string
  hotels: FormHotel[]; places: FormPlace[]; packages: FormPackage[]
  dates: FormDate[]; discounts: Partial<Record<TourCurrency, number>>
  itineraries: { key: string; dayNumber: number; title: string; description: string }[]
  services: { key: string; name: string; description: string; isIncluded: boolean }[]
}

export const uid = () => Math.random().toString(36).slice(2, 10)
export const emptyRates = (): FormRates => ({ doublePrice: 0, singlePrice: 0, extraBedPrice: 0, childNoBedPrice: 0, infantPrice: 0 })
export const emptyForm = (): TourFormV2 => ({
  title: "", slug: "", tourKind: "SINGLE", placeCount: 2,
  countryId: "", cityId: "", categoryId: "", transportType: "هوایی", status: "DRAFT",
  primaryCurrency: "IRR", secondaryCurrency: "", shortDescription: "", description: "",
  hotels: [], places: [], packages: [], dates: [], discounts: {}, itineraries: [], services: [],
})
export const activeCurrencies = (f: TourFormV2): TourCurrency[] => f.secondaryCurrency ? [f.primaryCurrency, f.secondaryCurrency] : [f.primaryCurrency]
export const priceUnits = (f: TourFormV2): { key: string; prices: Partial<Record<TourCurrency, FormRates>> }[] =>
  f.tourKind === "COMBINED" ? f.packages : f.hotels
export const nightsTotal = (f: TourFormV2) =>
  f.tourKind === "COMBINED" ? f.places.reduce((s, p) => s + (p.nights || 0), 0) : f.hotels.reduce((s, h) => s + (h.nights || 0), 0)

export function ensureCombined(f: TourFormV2): TourFormV2 {
  if (f.tourKind !== "COMBINED") return f
  const n = f.placeCount || 2
  const places = [...f.places]
  while (places.length < n) places.push({ key: uid(), countryId: "", cityId: "", nights: 2 })
  const packages = f.packages.map((p) => {
    const slots = [...p.slots]
    while (slots.length < n) slots.push(null)
    return { ...p, slots: slots.slice(0, n) }
  })
  return { ...f, places: places.slice(0, n), packages }
}

export function dateMins(f: TourFormV2, date: FormDate | null): Record<string, Record<RateType, number>> {
  const units = priceUnits(f)
  const out: Record<string, Record<RateType, number>> = {}
  for (const cur of activeCurrencies(f)) {
    const withCur = units.filter((u) => u.prices[cur])
    out[cur] = {} as Record<RateType, number>
    for (const rt of RATE_TYPES) {
      if (!withCur.length) { out[cur][rt.key] = 0; continue }
      let min = Infinity
      for (const u of withCur) {
        const base = u.prices[cur]![rt.field] ?? 0
        const delta = date?.adjustments.find((a) => a.unitKey === u.key && a.currency === cur && a.rateType === rt.key)?.delta ?? 0
        min = Math.min(min, base + delta)
      }
      out[cur][rt.key] = Number.isFinite(min) ? Math.max(0, Math.round(min)) : 0
    }
  }
  return out
}
export function tourMins(f: TourFormV2) {
  if (!f.dates.length) return dateMins(f, null)
  const per = f.dates.map((d) => dateMins(f, d))
  const out: Record<string, Record<RateType, number>> = {}
  for (const cur of activeCurrencies(f)) {
    out[cur] = {} as Record<RateType, number>
    for (const rt of RATE_TYPES) out[cur][rt.key] = Math.min(...per.map((p) => p[cur]?.[rt.key] ?? 0))
  }
  return out
}
export const fromPrice = (f: TourFormV2, cur: TourCurrency) =>
  Math.round((tourMins(f)[cur]?.DOUBLE ?? 0) * (1 - (f.discounts[cur] ?? 0) / 100))

export const latinSlug = (s: string) =>
  s.toLowerCase().trim().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "")

export function buildPayload(f: TourFormV2): TourPayload {
  if (!f.title.trim()) throw new Error("عنوان تور الزامی است")
  if (!SLUG_RE.test(f.slug)) throw new Error("slug باید لاتین و kebab-case باشد")
  const curs = activeCurrencies(f)
  if (f.secondaryCurrency && f.secondaryCurrency === f.primaryCurrency) throw new Error("ارز دوم باید متفاوت باشد")

  const priceMap = (prices: Partial<Record<TourCurrency, FormRates>>, label: string) => {
    const out: any = {}
    for (const c of curs) {
      const r = prices[c]
      if (!r || r.doublePrice <= 0) throw new Error(`نرخ دبل ${label} در ارز ${currencyLabel(c)} الزامی است`)
      out[c] = r
    }
    return out
  }

  let hotels: any[] = [], places: any[] = [], packages: any[] = []
  let nights = 0

  if (f.tourKind === "COMBINED") {
    if (f.places.length !== f.placeCount) throw new Error("تعداد مکان‌ها با تنظیمات پایه نمی‌خواند")
    f.places.forEach((p, i) => { if (!p.countryId) throw new Error(`کشور مکان ${i + 1} را انتخاب کنید`) })
    if (!f.packages.length) throw new Error("حداقل یک ردیف ترکیب هتل لازم است")
    f.packages.forEach((pk, i) => {
      pk.slots.forEach((s, j) => { if (!s?.hotelId) throw new Error(`هتل مکان ${j + 1} در ردیف ${i + 1} انتخاب نشده`) })
    })
    places = f.places.map((p) => ({ destinationId: p.cityId || p.countryId, nights: p.nights }))
    packages = f.packages.map((pk, i) => ({
      priority: i + 1, label: pk.label || undefined,
      prices: priceMap(pk.prices, `ردیف ${i + 1}`),
      items: pk.slots.map((s, j) => ({ placeIndex: j + 1, hotelId: s!.hotelId })),
    }))
    nights = f.places.reduce((s, p) => s + p.nights, 0)
  } else {
    if (!f.countryId) throw new Error("کشور مقصد را انتخاب کنید")
    hotels = f.hotels.map((h, i) => ({ hotelId: h.hotelId, nights: 0, priority: i + 1, prices: priceMap(h.prices, `هتل ${i + 1}`) }))
  }

  const dates = f.dates.map((d, i) => {
    const s = parseJalaliDate(d.startDate), e = parseJalaliDate(d.endDate)
    if (!s || !e) throw new Error(`تاریخ ردیف ${i + 1} نامعتبر است (۱۴۰۵/۰۹/۲۴)`)
    if (e < s) throw new Error(`تاریخ پایان ردیف ${i + 1} قبل از شروع است`)
    if (!d.totalCapacity) throw new Error(`ظرفیت ردیف ${i + 1} باید حداقل ۱ باشد`)
    const adjustments = d.adjustments.filter((a) => a.delta !== 0).map((a) => {
      if (f.tourKind === "COMBINED") {
        const idx = f.packages.findIndex((p) => p.key === a.unitKey)
        return idx >= 0 ? { packageIndex: idx + 1, currency: a.currency, rateType: a.rateType, delta: a.delta } : null
      }
      const h = f.hotels.find((x) => x.key === a.unitKey)
      return h ? { hotelId: h.hotelId, currency: a.currency, rateType: a.rateType, delta: a.delta } : null
    }).filter(Boolean) as any[]
    return { startDate: s.toISOString(), endDate: e.toISOString(), totalCapacity: d.totalCapacity, remainingCapacity: d.remainingCapacity ?? d.totalCapacity, status: d.status || "ACTIVE", adjustments }
  })

  if (!nights && dates.length) nights = calcNights(f.dates[0].startDate, f.dates[0].endDate) ?? 0
  const discounts: Record<string, number> = {}
  for (const c of curs) discounts[c] = Math.min(100, Math.max(0, f.discounts[c] ?? 0))

  return {
    title: f.title.trim(), slug: f.slug, tourKind: f.tourKind,
    placeCount: f.tourKind === "COMBINED" ? f.placeCount : null,
    description: f.description || undefined, shortDescription: f.shortDescription || undefined,
    categoryId: f.categoryId || undefined,
    destinationId: f.tourKind === "COMBINED" ? (f.places[0]?.cityId || f.places[0]?.countryId || undefined) : (f.cityId || f.countryId),
    status: f.status, transportType: f.transportType || undefined,
    durationNights: nights || undefined, durationDays: nights ? nights + 1 : undefined,
    primaryCurrency: f.primaryCurrency, secondaryCurrency: f.secondaryCurrency || null,
    discounts, hotels, places, packages, dates,
    itineraries: f.itineraries.filter((x) => x.title.trim()).map((x, i) => ({ dayNumber: i + 1, title: x.title, description: x.description, order: i + 1 })),
    services: f.services.filter((x) => x.name.trim()).map((x) => ({ name: x.name, description: x.description, isIncluded: x.isIncluded })),
  }
}

export function formFromApi(t: any): TourFormV2 {
  const f = emptyForm()
  f.title = t.title ?? ""; f.slug = t.slug ?? ""
  f.tourKind = t.tourKind ?? "SINGLE"; f.placeCount = t.placeCount ?? 2
  f.description = t.description ?? ""; f.shortDescription = t.shortDescription ?? ""
  f.categoryId = t.categoryId ?? t.category?.id ?? ""
  f.transportType = t.transportType ?? "هوایی"; f.status = t.status ?? "DRAFT"
  f.primaryCurrency = t.primaryCurrency ?? "IRR"; f.secondaryCurrency = t.secondaryCurrency ?? ""
  f.discounts = t.discounts ?? {}
  if (t.destination?.parent) { f.countryId = t.destination.parent.id; f.cityId = t.destination.id }
  else { f.countryId = t.destination?.id ?? ""; f.cityId = "" }

  const ratesFrom = (rows: any[]) => {
    const p: Partial<Record<TourCurrency, FormRates>> = {}
    for (const r of rows ?? []) p[r.currency as TourCurrency] = {
      doublePrice: r.doublePrice ?? 0, singlePrice: r.singlePrice ?? 0, extraBedPrice: r.extraBedPrice ?? 0,
      childNoBedPrice: r.childNoBedPrice ?? 0, infantPrice: r.infantPrice ?? 0,
    }
    return p
  }
  const slotFrom = (h: any): FormSlot => ({ hotelId: h.id, name: h.name, city: h.city, country: h.country, stars: h.stars, image: h.featuredImage })

  f.hotels = (t.hotelRelations ?? []).map((rel: any) => ({
    key: rel.id ?? uid(), hotelId: rel.hotelId, name: rel.hotel?.name ?? "هتل",
    city: rel.hotel?.city, country: rel.hotel?.country, stars: rel.hotel?.stars,
    image: rel.hotel?.featuredImage, nights: rel.nights ?? 0, prices: ratesFrom(rel.prices),
  }))

  const placeKeyById = new Map<string, string>()
  f.places = (t.places ?? []).sort((a: any, b: any) => a.index - b.index).map((p: any) => {
    const key = p.id ?? uid(); placeKeyById.set(p.id, key)
    const d = p.destination
    return { key, countryId: d?.parent?.id ?? d?.id ?? "", cityId: d?.parent ? d.id : "", nights: p.nights ?? 2 }
  })

  const pkgKeyById = new Map<string, string>()
  f.packages = (t.hotelPackages ?? []).map((pk: any) => {
    const key = pk.id ?? uid(); pkgKeyById.set(pk.id, key)
    const slots: (FormSlot | null)[] = Array(f.placeCount || (t.places ?? []).length || 2).fill(null)
    for (const it of pk.items ?? []) {
      const idx = (t.places ?? []).findIndex((p: any) => p.id === it.placeId)
      if (idx >= 0 && idx < slots.length) slots[idx] = slotFrom(it.hotel)
    }
    return { key, label: pk.label ?? "", slots, prices: ratesFrom(pk.prices) }
  })

  const relKey = new Map<string, string>(f.hotels.map((h) => [h.key, h.key]))
  f.dates = (t.dates ?? []).map((d: any) => ({
    key: d.id ?? uid(),
    startDate: formatJalaliDate(new Date(d.startDate)), endDate: formatJalaliDate(new Date(d.endDate)),
    totalCapacity: d.totalCapacity ?? 1, remainingCapacity: d.remainingCapacity ?? d.totalCapacity ?? 1,
    status: d.status ?? "ACTIVE",
    adjustments: (d.adjustments ?? []).map((a: any) => ({
      unitKey: a.packageId ? (pkgKeyById.get(a.packageId) ?? "") : (relKey.get(a.relationId) ?? ""),
      currency: a.currency, rateType: a.rateType, delta: a.delta ?? 0,
    })).filter((a: FormAdjustment) => a.unitKey),
  }))

  f.itineraries = (t.itineraries ?? []).map((x: any) => ({ key: uid(), dayNumber: x.dayNumber, title: x.title ?? "", description: x.description ?? "" }))
  f.services = (t.services ?? []).map((x: any) => ({ key: uid(), name: x.name ?? "", description: x.description ?? "", isIncluded: x.isIncluded ?? true }))
  return ensureCombined(f)
}
