/* تایپ‌ها + تبدیل خالص (کلاینت و سرور مشترک) */
export interface ExchangeRate {
  code: string; name_fa: string; price_rial: number; price_toman: number
  change_percent: number | null; provider_date: string | null; provider_time: string | null
  updated_at: string | null; fetched_at: string | null; source: string; is_manual: boolean
}
export interface ExchangeRatesPayload {
  unit: string; margin_percent: number; stale_minutes: number
  updated_at: string | null; rates: ExchangeRate[]
}
export function toToman(amount: number, currency: string | null | undefined, fx: ExchangeRatesPayload | null): number | null {
  if (!Number.isFinite(amount)) return null
  const cur = (currency || "").toUpperCase()
  if (["IRT", "TOMAN", "TMN"].includes(cur)) return Math.round(amount)
  if (cur === "IRR") return Math.round(amount / 10)
  const r = fx?.rates?.find((x) => x.code === cur)
  if (!r || r.price_rial <= 0) return null
  const margin = fx?.margin_percent ?? 0
  return Math.round(amount * (r.price_rial / 10) * (1 + margin / 100))
}
