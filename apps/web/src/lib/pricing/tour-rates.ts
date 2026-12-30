/**
 * تنها نقطه‌ی محاسبه‌ی نرخ نمایشی تور در فرانت.
 * قاعده‌ی بک‌اند: computedPrices خام است، ولی adultPrice/singlePrice/childPrice/infantPrice
 * روی TourDate از قبل تخفیف خورده‌اند (رفع باگ تخفیف دوباره).
 */
import type { ApiTour, ApiTourDate, ApiTourHotelRelation, ApiTourHotelPackage, ApiRatePrice } from "@/types/tour";

export const RATE_KEYS = ["double", "single", "extraBed", "childNoBed", "infant"] as const;
export type RateKey = (typeof RATE_KEYS)[number];

const STORED_FIELD: Record<RateKey, "adultPrice" | "singlePrice" | "childPrice" | "infantPrice" | null> = {
  double: "adultPrice", single: "singlePrice", extraBed: null, childNoBed: "childPrice", infant: "infantPrice",
};

export function applyDiscount(value: number, percent: number): number {
  const p = Number(percent) || 0;
  return Math.round((Number(value) || 0) * (1 - p / 100));
}

export function finalRate(d: ApiTourDate | undefined, currency: string, key: RateKey, discountPct: number): number {
  if (!d) return 0;
  const cp = d.computedPrices?.[currency] as Record<string, number | undefined> | undefined;
  let raw = Number(cp?.[key]) || 0;
  if (!raw && key === "double") raw = Number(cp?.adult) || 0; // سازگاری با کلید adult
  if (raw > 0) return applyDiscount(raw, discountPct);
  const field = STORED_FIELD[key];
  return field ? Number(d[field]) || 0 : 0; // از قبل تخفیف خورده — دوباره تخفیف نزن
}

/** تاریخ‌های فعالِ آینده — تنها مرجع «کدام تاریخ‌ها معتبرند» */
export function activeTourDates(t: ApiTour, now: number = Date.now()): ApiTourDate[] {
  return (t.dates ?? [])
    .filter((d) => (d.status || "").toUpperCase() === "ACTIVE" && new Date(d.startDate).getTime() > now)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

/** کمترین نرخ نمایشی یک ارز بین تاریخ‌های معتبر (بدون تخفیف دوباره) */
export function minRateForCurrency(t: ApiTour, currency: string, now: number = Date.now()): number {
  const disc = Number(t.discounts?.[currency]) || 0;
  let best = 0;
  for (const d of activeTourDates(t, now)) {
    const v = finalRate(d, currency, "double", disc);
    if (v > 0) best = best === 0 ? v : Math.min(best, v);
  }
  return best;
}

/** قیمت نمایشی «از …» تور — ارز اصلی + fallback نرخ ثابت */
export function tourDisplayPrice(t: ApiTour, now: number = Date.now()): number {
  const primary = t.primaryCurrency || "IRR";
  const p = minRateForCurrency(t, primary, now);
  if (p > 0) return p;
  const base = (fixedPrimaryValue(t, "double") || fixedPrimaryValue(t, "single"));
  return applyDiscount(base, Number(t.discounts?.[primary]) || 0);
}

/** کمترین نرخ اصلی (بدون تخفیف) بین تاریخ‌های معتبر — برای نمایش خط‌خورده */
export function tourOriginalPrice(t: ApiTour, now: number = Date.now()): number {
  const primary = t.primaryCurrency || "IRR";
  const disc = Number(t.discounts?.[primary]) || 0;
  const factor = 1 - disc / 100;
  let best = 0;
  for (const d of activeTourDates(t, now)) {
    const cp = d.computedPrices?.[primary] as Record<string, number | undefined> | undefined;
    let raw = Number(cp?.double) || Number(cp?.adult) || 0;
    if (!raw) {
      const stored = Number(d.adultPrice) || 0;
      raw = factor > 0 ? Math.round(stored / factor) : stored;
    }
    if (raw > 0) best = best === 0 ? raw : Math.min(best, raw);
  }
  if (best > 0) return best;
  return (fixedPrimaryValue(t, "double") || fixedPrimaryValue(t, "single"));
}

/** نرخ اصلی (بدون تخفیف) یک ردیف — برای نمایش خط‌خورده در جدول نرخ‌ها */
export function originalRate(d: ApiTourDate | undefined, currency: string, key: RateKey, discountPct: number): number {
  if (!d) return 0;
  const cp = d.computedPrices?.[currency] as Record<string, number | undefined> | undefined;
  let raw = Number(cp?.[key]) || 0;
  if (!raw && key === "double") raw = Number(cp?.adult) || 0;
  if (raw > 0) return raw;
  const field = STORED_FIELD[key];
  const stored = field ? Number(d[field]) || 0 : 0;
  const factor = 1 - (Number(discountPct) || 0) / 100;
  return factor > 0 ? Math.round(stored / factor) : stored;
}


/* ═══ نقشه کلید نرخ به فیلد بک‌اند ═══ */
const RATE_FIELD: Record<RateKey, string> = {
  double: "doublePrice", single: "singlePrice", extraBed: "extraBedPrice",
  childNoBed: "childNoBedPrice", infant: "infantPrice",
};
const RATE_TYPE: Record<RateKey, string> = {
  double: "DOUBLE", single: "SINGLE", extraBed: "EXTRA_BED",
  childNoBed: "CHILD_NO_BED", infant: "INFANT",
};

/** مقدار نرخ ثابت ارز اصلی (هر دو سبک کلید: doublePrice یا double) */
export function fixedPrimaryValue(t: ApiTour, key: RateKey): number {
  const fp = t.fixedPrimaryRates as Record<string, number> | null | undefined;
  if (!fp) return 0;
  return Number(fp[RATE_FIELD[key]] ?? fp[key]) || 0;
}

function rateFieldOf(prices: ApiRatePrice[] | undefined, currency: string, key: RateKey): number {
  const p = (prices ?? []).find((x) => x.currency === currency);
  return Number((p as Record<string, number | undefined> | undefined)?.[RATE_FIELD[key]]) || 0;
}

function segmentSum(t: ApiTour, currency: string, key: RateKey): number {
  return (t.cruiseSegments ?? []).reduce((s, seg) => s + rateFieldOf(seg.prices, currency, key), 0);
}

function segmentDelta(date: ApiTourDate | undefined, currency: string, key: RateKey): number {
  const rt = RATE_TYPE[key];
  return (date?.adjustments ?? [])
    .filter((a) => a.segmentId != null && a.currency === currency && a.rateType === rt)
    .reduce((s, a) => s + (Number(a.delta) || 0), 0);
}

/** نرخ اختصاصی یک هتل در یک تاریخ (بازتولید منطق computeDatePrices بک‌اند، per-unit) */
export function hotelRate(
  t: ApiTour, rel: ApiTourHotelRelation, date: ApiTourDate | undefined, currency: string, key: RateKey,
): { final: number; original: number } {
  const primary = t.primaryCurrency || "IRR";
  const isFixedPrimary = !!t.fixedPrimaryRates && currency === primary;
  const common = segmentSum(t, currency, key) + segmentDelta(date, currency, key) + (isFixedPrimary ? fixedPrimaryValue(t, key) : 0);
  const base = isFixedPrimary ? 0 : rateFieldOf(rel.prices, currency, key);
  const rt = RATE_TYPE[key];
  const unitDelta = (date?.adjustments ?? [])
    .filter((a) => a.relationId === rel.id && a.currency === currency && a.rateType === rt)
    .reduce((s, a) => s + (Number(a.delta) || 0), 0);
  const original = Math.max(0, Math.round(base + common + unitDelta));
  const disc = Number(t.discounts?.[currency]) || 0;
  return { final: applyDiscount(original, disc), original };
}

/** «شروع از» = کمترین نرخ بین هتل‌ها در یک تاریخ */
export function tourHotelFromPrice(t: ApiTour, date: ApiTourDate | undefined, currency: string): number {
  let best = 0;
  for (const rel of t.hotelRelations ?? []) {
    const v = hotelRate(t, rel, date, currency, "double").final;
    if (v > 0) best = best === 0 ? v : Math.min(best, v);
  }
  return best;
}


/** نرخ اختصاصی یک پکیج (تور ترکیبی) در یک تاریخ */
export function packageRate(t: ApiTour, pkg: ApiTourHotelPackage, date: ApiTourDate | undefined, currency: string, key: RateKey): { final: number; original: number } {
  const primary = t.primaryCurrency || "IRR";
  const isFixedPrimary = !!t.fixedPrimaryRates && currency === primary;
  const common = segmentSum(t, currency, key) + segmentDelta(date, currency, key) + (isFixedPrimary ? fixedPrimaryValue(t, key) : 0);
  const base = isFixedPrimary ? 0 : rateFieldOf(pkg.prices, currency, key);
  const rt = RATE_TYPE[key];
  const unitDelta = (date?.adjustments ?? []).filter((a) => a.packageId === pkg.id && a.currency === currency && a.rateType === rt).reduce((s, a) => s + (Number(a.delta) || 0), 0);
  const original = Math.max(0, Math.round(base + common + unitDelta));
  const disc = Number(t.discounts?.[currency]) || 0;
  return { final: applyDiscount(original, disc), original };
}

/** «شروع از» = کمترین نرخ بین پکیج‌ها */
export function tourPackageFromPrice(t: ApiTour, date: ApiTourDate | undefined, currency: string): number {
  let best = 0;
  for (const pkg of t.hotelPackages ?? []) {
    const v = packageRate(t, pkg, date, currency, "double").final;
    if (v > 0) best = best === 0 ? v : Math.min(best, v);
  }
  return best;
}
