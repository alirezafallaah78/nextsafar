import { currencyLabels } from "./tours-api"
export type MoneyUnit = "rial" | "toman"
export function adminTourMoney(amount: number, currency: string | null | undefined, unit: MoneyUnit): { amount: number; label: string } {
  const cur = (currency || "IRR").toUpperCase()
  const n = Number(amount) || 0
  if (cur === "IRR" || cur === "IRT" || cur === "TOMAN") { const rial = n * 10; return { amount: Math.round(unit === "toman" ? rial / 10 : rial), label: unit === "toman" ? "تومان" : "ریال" } }
  return { amount: n, label: (currencyLabels as Record<string,string>)[cur] || cur }
}
