export type MoneyUnit = 'rial' | 'toman';
export function normalizeUnit(raw: any): MoneyUnit { const s = String(raw ?? '').trim().toUpperCase(); return (s === 'IRT' || s === 'TOMAN' || s === 'TMN') ? 'toman' : 'rial'; }
export function unitLabel(u: MoneyUnit) { return u === 'toman' ? 'تومان' : 'ریال'; }
