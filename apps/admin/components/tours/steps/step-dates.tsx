"use client"

import { useState } from "react"
import { CalendarDays, ChevronDown, ChevronUp, Plus, SlidersHorizontal, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { calcNights, faNum, parseJalaliDate, todayJalali } from "@/lib/jalali"
import type { TourCurrency, RateType } from "@/lib/tours-api"
import { RATE_TYPES, activeCurrencies, currencyLabel, priceUnits, uid, type FormDate, type TourFormV2 } from "@/lib/tour-form"

interface Props { data: TourFormV2; onChange: (f: TourFormV2) => void }

export function StepDates({ data, onChange }: Props) {
  const [openAdj, setOpenAdj] = useState<string | null>(null)
  const [adjUnit, setAdjUnit] = useState<Record<string, string>>({})
  const units = priceUnits(data)
  const unitLabel = (k: string) => {
    if (data.tourKind === "COMBINED") { const i = data.packages.findIndex(p => p.key === k); return `ردیف ${i + 1}${data.packages[i]?.label ? " — " + data.packages[i].label : ""}` }
    return data.hotels.find(h => h.key === k)?.name ?? "هتل"
  }
  const curs = activeCurrencies(data)
  const dates = data.dates
  const set = (list: FormDate[]) => onChange({ ...data, dates: list })

  const add = () => set([...dates, { key: uid(), startDate: todayJalali(), endDate: "", totalCapacity: 20, remainingCapacity: 20, status: "ACTIVE", adjustments: [] }])
  const patch = (key: string, p: Partial<FormDate>) => set(dates.map((d) => (d.key === key ? { ...d, ...p } : d)))
  const remove = (key: string) => set(dates.filter((d) => d.key !== key))

  const setDelta = (d: FormDate, unitKey: string, cur: TourCurrency, rt: RateType, delta: number) => {
    const rest = d.adjustments.filter((a) => !(a.unitKey === unitKey && a.currency === cur && a.rateType === rt))
    patch(d.key, { adjustments: delta === 0 ? rest : [...rest, { unitKey, currency: cur, rateType: rt, delta }] })
  }
  const getDelta = (d: FormDate, unitKey: string, cur: TourCurrency, rt: RateType) =>
    d.adjustments.find((a) => a.unitKey === unitKey && a.currency === cur && a.rateType === rt)?.delta ?? 0

  return (
    <Panel title="تاریخ‌های حرکت" description="تاریخ اول = نرخ پایه. برای تاریخ‌های بعدی می‌توانید نرخ هر هتل را کم/زیاد کنید."
      action={<Button onClick={add} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark"><Plus className="ml-2 h-4 w-4" />افزودن تاریخ</Button>}>
      {dates.length === 0 ? (
        <div className="py-12 text-center">
          <CalendarDays className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">هنوز تاریخی اضافه نشده.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {dates.map((d, i) => {
            const nights = calcNights(d.startDate, d.endDate)
            const valid = !!parseJalaliDate(d.startDate) && !!parseJalaliDate(d.endDate)
            const canAdjust = dates.length > 1 && i > 0 && units.length > 0
            const selUnit = adjUnit[d.key] ?? units[0]?.key ?? ""
            const unit = units.find((u) => u.key === selUnit)
            return (
              <div key={d.key} className="rounded-lg border border-border bg-card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">{faNum(i + 1)}</span>
                    {i === 0 ? <Badge variant="info">نرخ پایه</Badge> : <Badge variant="secondary">قابل تعدیل</Badge>}
                    {nights !== null && <Badge variant="outline">{faNum(nights)} شب</Badge>}
                    {!valid && (d.startDate || d.endDate) && <Badge variant="warning">تاریخ نامعتبر</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    {canAdjust && (
                      <Button variant="ghost" size="sm" onClick={() => setOpenAdj(openAdj === d.key ? null : d.key)}>
                        <SlidersHorizontal className="ml-1.5 h-4 w-4" />تعدیل نرخ
                        {openAdj === d.key ? <ChevronUp className="mr-1 h-3.5 w-3.5" /> : <ChevronDown className="mr-1 h-3.5 w-3.5" />}
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => remove(d.key)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-5">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground">تاریخ رفت (جلالی)</Label>
                    <Input dir="ltr" value={d.startDate} onChange={(e) => patch(d.key, { startDate: e.target.value.trim() })} placeholder="1405/09/24" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground">تاریخ برگشت</Label>
                    <Input dir="ltr" value={d.endDate} onChange={(e) => patch(d.key, { endDate: e.target.value.trim() })} placeholder="1405/09/29" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground">ظرفیت کل</Label>
                    <Input type="number" min={1} value={d.totalCapacity}
                      onChange={(e) => { const v = Math.max(1, Number(e.target.value)); patch(d.key, { totalCapacity: v, remainingCapacity: Math.min(d.remainingCapacity, v) }) }} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground">ظرفیت باقی‌مانده</Label>
                    <Input type="number" min={0} max={d.totalCapacity} value={d.remainingCapacity}
                      onChange={(e) => patch(d.key, { remainingCapacity: Math.max(0, Math.min(d.totalCapacity, Number(e.target.value))) })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground">وضعیت</Label>
                    <Select value={d.status} onChange={(e) => patch(d.key, { status: e.target.value })}>
                      <option value="ACTIVE">فعال</option><option value="FULL">تکمیل</option><option value="CANCELLED">لغو</option>
                    </Select>
                  </div>
                </div>

                {canAdjust && openAdj === d.key && unit && (
                  <div className="mt-4 rounded-md border border-primary/30 bg-primary/5 p-3">
                    <div className="mb-3 w-64 space-y-1.5">
                      <Label className="text-xs font-bold text-muted-foreground">{data.tourKind === "COMBINED" ? "ردیف ترکیب" : "هتل مورد نظر"}</Label>
                      <Select value={selUnit} onChange={(e) => setAdjUnit((s) => ({ ...s, [d.key]: e.target.value }))}>
                        {units.map((u) => <option key={u.key} value={u.key}>{unitLabel(u.key)}</option>)}
                      </Select>
                    </div>
                    {curs.map((cur) => (
                      <div key={cur} className="mb-3">
                        <p className="mb-2 text-xs font-bold text-primary">{currencyLabel(cur)} — اختلاف نسبت به نرخ پایه (مثبت یا منفی)</p>
                        <div className="grid gap-3 md:grid-cols-5">
                          {RATE_TYPES.map((rt) => {
                            const base = unit.prices[cur]?.[rt.field] ?? 0
                            const delta = getDelta(d, unit.key, cur, rt.key)
                            return (
                              <div key={rt.key} className="space-y-1">
                                <Label className="text-[11px] font-bold text-muted-foreground">{rt.label}</Label>
                                <Input type="number" dir="ltr" value={delta} onChange={(e) => setDelta(d, unit.key, cur, rt.key, Number(e.target.value))} />
                                <p className="text-[10px] text-muted-foreground">نهایی: {faNum(Math.max(0, base + delta))}</p>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Panel>
  )
}