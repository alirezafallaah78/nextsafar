import type { MoneyUnit } from "@/lib/money";
export interface FxRate { code: string; price_rial: number }
/* قیمت تور: IRR=تومان؛ ارزی=با نرخ صرافی → canonical ریال → واحد سایت */
export function tourMoney(amount: number, currency: string | null | undefined, unit: MoneyUnit, rates?: FxRate[] | null): { amount: number; label: string } {
  const cur = (currency || "IRR").toUpperCase();
  const n = Number(amount) || 0;
  let rial: number;
  if (cur === "IRR" || cur === "IRT" || cur === "TOMAN") rial = n * 10;
  else { const r = (rates || []).find((x) => x.code === cur); rial = r && r.price_rial > 0 ? n * r.price_rial : n; }
  return { amount: Math.round(unit === "toman" ? rial / 10 : rial), label: unit === "toman" ? "تومان" : "ریال" };
}
