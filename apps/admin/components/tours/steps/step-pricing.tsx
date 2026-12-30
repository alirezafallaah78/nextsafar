"use client"

import { Percent } from "lucide-react"
import { Input } from "@/components/ui/input"

import { Panel } from "@/components/dashboard/panel"
import { faNum } from "@/lib/jalali"
import { RATE_TYPES, activeCurrencies, currencyLabel, fromPrice, priceUnits, tourMins, type TourFormV2 } from "@/lib/tour-form"
import { useAdminSiteCurrency } from "@/lib/site-currency"
import { adminTourMoney } from "@/lib/money"
import type { TourCurrency } from "@/lib/tours-api"
interface Props { data: TourFormV2; onChange: (f: TourFormV2) => void }

export function StepPricing({ data, onChange }: Props) {
  const curs = activeCurrencies(data)
  const mins = tourMins(data)
  const { unit } = useAdminSiteCurrency()
  const lbl = (c: TourCurrency) => (c === "IRR" ? (unit === "toman" ? "تومان" : "ریال") : currencyLabel(c))
  const val = (n: number, c: TourCurrency) => adminTourMoney(n, c, unit).amount

  if (priceUnits(data).length === 0) {
    return <Panel title="قیمت‌گذاری"><p className="py-8 text-center text-sm text-muted-foreground">ابتدا در مرحله «هتل‌ها و نرخ‌ها» هتل/ردیف و نرخ وارد کنید.</p></Panel>
  }

  return (
    <div className="space-y-6">
      <Panel title="کمترین نرخ‌ها" description="محاسبه‌شده از نرخ هتل‌ها و تعدیل تاریخ‌ها (قبل از تخفیف)">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-right text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-3 font-medium">نوع نرخ</th>
                {curs.map((c) => <th key={c} className="py-3 font-medium">{lbl(c)}</th>)}
              </tr>
            </thead>
            <tbody>
              {RATE_TYPES.map((rt) => (
                <tr key={rt.key} className="border-b border-border/50 last:border-0">
                  <td className="py-3 font-bold text-foreground">{rt.label}</td>
                  {curs.map((c) => <td key={c} className="py-3 tabular-nums text-muted-foreground">{faNum(val(mins[c]?.[rt.minKey] ?? 0, c))}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="تخفیف" description="درصد تخفیف به تفکیک ارز (۰ تا ۱۰۰)">
        <div className="grid gap-5 md:grid-cols-2">
          {curs.map((cur) => {
            const disc = data.discounts[cur] ?? 0
            const final = fromPrice(data, cur)
            return (
              <div key={cur} className="rounded-lg border border-border bg-card p-4">
                <p className="mb-3 text-sm font-bold text-foreground">{lbl(cur)} ({cur})</p>
                <div className="relative mb-3">
                  <Percent className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
                  <Input type="number" min={0} max={100} dir="ltr" value={disc}
                    onChange={(e) => onChange({ ...data, discounts: { ...data.discounts, [cur]: Math.min(100, Math.max(0, Number(e.target.value))) } })}
                    className="pr-10" />
                </div>
                <div className="rounded-md bg-primary/10 p-3">
                  <p className="text-xs font-bold text-primary">شروع قیمت (دبل، پس از تخفیف)</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-foreground">{faNum(val(final, cur))} <span className="text-sm text-muted-foreground">{lbl(cur)}</span></p>
                  {disc > 0 && <p className="mt-1 text-xs text-muted-foreground line-through">{faNum(val(mins[cur]?.double ?? 0, cur))}</p>}
                </div>
              </div>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}