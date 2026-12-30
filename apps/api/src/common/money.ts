export type MoneyUnit = 'rial' | 'toman';
export function normalizeUnit(raw: any): MoneyUnit { const s = String(raw ?? '').trim().toUpperCase(); return (s === 'IRT' || s === 'TOMAN' || s === 'TMN') ? 'toman' : 'rial'; }
export function unitLabel(u: MoneyUnit) { return u === 'toman' ? 'تومان' : 'ریال'; }
export function rialTo(rial: number, u: MoneyUnit) { return u === 'toman' ? rial / 10 : rial; }
export function toRial(amount: number, u: MoneyUnit) { return u === 'toman' ? amount * 10 : amount; }
export function moneyPayload(rial: number | null | undefined, u: MoneyUnit) {
  if (rial == null || !Number.isFinite(rial)) return { amount_rial: null, amount: null, display_unit: u, display_label: unitLabel(u) };
  return { amount_rial: Math.round(rial), amount: Math.round(rialTo(rial, u)), display_unit: u, display_label: unitLabel(u) };
}
