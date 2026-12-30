export interface ExchangeRate {
  code: string; name_fa: string; price_rial: number; price_toman: number; price_display: number
  change_percent: number | null; provider_date: string | null; provider_time: string | null
  updated_at: string | null; fetched_at: string | null; source: string; is_manual: boolean
}
export interface ExchangeRatesPayload {
  unit: string; display_unit: 'rial' | 'toman'; display_label: string
  margin_percent: number; stale_minutes: number; updated_at: string | null; rates: ExchangeRate[]
}
export function toDisplay(amount: number, currency: string | null | undefined, fx: ExchangeRatesPayload | null): number | null {
  if (!Number.isFinite(amount)) return null
  const cur = (currency || "").toUpperCase()
  let rial: number
  if (["IRT", "TOMAN", "TMN"].includes(cur)) rial = amount * 10
  else if (cur === "IRR") rial = amount
  else { const r = fx?.rates?.find((x) => x.code === cur); if (!r || r.price_rial <= 0) return null; rial = amount * r.price_rial * (1 + (fx?.margin_percent ?? 0) / 100) }
  return Math.round(fx?.display_unit === "toman" ? rial / 10 : rial)
}
export function toToman(amount: number, currency: string | null | undefined, fx: ExchangeRatesPayload | null): number | null {
  if (!Number.isFinite(amount)) return null
  const cur = (currency || "").toUpperCase()
  if (["IRT", "TOMAN", "TMN"].includes(cur)) return Math.round(amount)
  if (cur === "IRR") return Math.round(amount / 10)
  const r = fx?.rates?.find((x) => x.code === cur); if (!r || r.price_rial <= 0) return null
  return Math.round(amount * (r.price_rial / 10) * (1 + (fx?.margin_percent ?? 0) / 100))
}
