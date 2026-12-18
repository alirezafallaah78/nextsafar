/**
 * تنها نقطه‌ی محاسبه‌ی نرخ نمایشی تور در فرانت.
 * قاعده‌ی بک‌اند: computedPrices خام است، ولی adultPrice/singlePrice/childPrice/infantPrice
 * روی TourDate از قبل تخفیف خورده‌اند (رفع باگ تخفیف دوباره).
 * TODO(معماری): با اضافه‌شدن finalPrices در Node Core این فایل حذف می‌شود.
 */
import type { ApiTourDate } from "@/types/tour";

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
  const raw = Number(cp?.[key]) || 0;
  if (raw > 0) return applyDiscount(raw, discountPct);
  const field = STORED_FIELD[key];
  return field ? Number(d[field]) || 0 : 0;
}
