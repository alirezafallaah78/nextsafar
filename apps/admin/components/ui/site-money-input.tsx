"use client"
import { MoneyInput } from "@/components/ui/money-input"
import { useAdminSiteCurrency } from "@/lib/site-currency"
import { currencyLabels } from "@/lib/tours-api"

interface Props { value: number; onChange: (v: number) => void; currency: string; placeholder?: string; className?: string; id?: string; disabled?: boolean }

/* نمایش/ورود به واحد سایت؛ ذخیره در واحد پایه (تومان برای IRR) — داده‌های موجود تغییر نمی‌کنند */
export function SiteMoneyInput({ value, onChange, currency, ...rest }: Props) {
  const { unit } = useAdminSiteCurrency()
  const cur = (currency || "IRR").toUpperCase()
  const isIrr = cur === "IRR"
  const scale = isIrr && unit === "rial" ? 10 : 1
  const suffix = isIrr ? (unit === "toman" ? "تومان" : "ریال") : ((currencyLabels as Record<string, string>)[cur] || cur)
  return (
    <MoneyInput
      value={Math.round((Number(value) || 0) * scale)}
      onChange={(v) => onChange(Math.round((Number(v) || 0) / scale))}
      suffix={suffix}
      {...rest}
    />
  )
}
