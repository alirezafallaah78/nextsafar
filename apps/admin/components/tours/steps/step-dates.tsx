/* eslint-disable @typescript-eslint/no-explicit-any */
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
const SEG_FA: Record<string, string> = { HOTEL: "هتل", FLIGHT: "پرواز", TRAIN: "قطار", TRANSFER: "ترانسفر" }

export function StepDates({ data, onChange }: Props) {
  const [openAdj, setOpenAdj] = useState<string | null>(null)
  const [adjTarget, setAdjTarget] = useState<Record<string, string>>({})
  const isVehicle = data.tourKind === "CRUISE" || data.tourKind === "TRAIN"
  const units = priceUnits(data) as any[]
  const curs = activeCurrencies(data)
  const dates = data.dates
  const set = (list: FormDate[]) => onChange({ ...data, dates: list })

  const unitLabel = (i: number) => {
    if (data.tourKind === "COMBINED") return `ردیف ${i + 1}${data.packages[i]?.label ? " — " + data.packages[i].label : ""}`
    if (isVehicle) return `${data.cabins[i]?.name || "کابین " + (i + 1)}${data.cabins[i]?.code ? " (" + data.cabins[i].code + ")" : ""}`
    return data.hotels[i]?.name ?? "هتل " + (i + 1)
  }
  const segLabel = (s: any, i: number) => {
    const name = s.kind === "HOTEL" ? (s.hotel?.name ?? "") : [s.originText, s.destinationText].filter(Boolean).join(" → ")
    return `${SEG_FA[s.kind] ?? s.kind} ${i + 1}${name ? " — " + name : ""}`
  }
  const targets = [
    ...units.map((u, i) => ({
      id: `u${i}`, label: unitLabel(i), prices: u.prices ?? {},
      fields: data.tourKind === "COMBINED" ? { packageIndex: i + 1 } : isVehicle ? { cabinIndex: i + 1 } : { hotelId: u.hotelId },
    })),
    ...data.segments.map((s, i) => ({ id: `s${i}`, label: segLabel(s, i), prices: s.prices ?? {}, fields: { segmentIndex: i + 1 } })),
  ]
  const sameTarget = (a: any, t: any) =>
    t.fields.segmentIndex != null ? a.segmentIndex === t.fields.segmentIndex
    : t.fields.packageIndex != null ? a.packageIndex === t.fields.packageIndex
    : t.fields.cabinIndex != null ? a.cabinIndex === t.fields.cabinIndex
    : a.hotelId === t.fields.hotelId

  const add = () => set([...dates, { key: uid(), startDate: todayJalali(), endDate: "", totalCapacity: 20, remainingCapacity: 20, status: "ACTIVE", adjustments: [] }])
  const patch = (key: string, p: Partial<FormDate>) => set(dates.map((d) => (d.key === key ? { ...d, ...p } : d)))
  const remove = (key: string) => set(dates.filter((d) => d.key !== key))
  const setDelta = (d: FormDate, t: any, cur: TourCurrency, rt: RateType, delta: number) => {
    const rest = d.adjustments.filter((a: any) => !(sameTarget(a, t) && a.currency === cur && a.rateType === rt))
    patch(d.key, { adjustments: delta === 0 ? rest : [...rest, { ...t.fields, currency: cur, rateType: rt, delta }] })
  }
  const getDelta = (d: FormDate, t: any, cur: TourCurrency, rt: RateType) =>
    d.adjustments.find((a: any) => sameTarget(a, t) && a.currency === cur && a.rateType === rt)?.delta ?? 0

  return (
    <Panel title="تاریخ‌های حرکت" description="تاریخ اول = نرخ پایه. برای تاریخ‌های بعدی می‌توانید نرخ هر واحد (هتل/کابین/ردیف) و هر بخش (پرواز/هتل/قطار/ترانسفر) را کم/زیاد کنید."
      action={<Button onClick={add} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark"><Plus className="ml-2 h-4 w-4" />افزودن تاریخ</Button>}>
      {dates.length === 0 ? (
        <div className="py-12 text-center"><CalendarDays className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" /><p className="text-sm text-muted-foreground">هنوز تاریخی اضافه نشده.</p></div>
      ) : (
        <div className="space-y-4">
          {dates.map((d, i) => {
            const nights = calcNights(d.startDate, d.endDate)
            const valid = !!parseJalaliDate(d.startDate) && !!parseJalaliDate(d.endDate)
            const canAdjust = dates.length > 1 && i > 0 && targets.length > 0
            const selId = adjTarget[d.key] ?? targets[0]?.id ?? ""
            const target = targets.find((t) => t.id === selId)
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
                  <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">تاریخ رفت (جلالی)</Label>
                    <Input dir="ltr" value={d.startDate} onChange={(e) => patch(d.key, { startDate: e.target.value.trim() })} placeholder="1405/09/24" /></div>
                  <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">تاریخ برگشت</Label>
                    <Input dir="ltr" value={d.endDate} onChange={(e) => patch(d.key, { endDate: e.target.value.trim() })} placeholder="1405/09/29" /></div>
                  <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">ظرفیت کل</Label>
                    <Input type="number" min={1} value={d.totalCapacity} onChange={(e) => { const v = Math.max(1, Number(e.target.value)); patch(d.key, { totalCapacity: v, remainingCapacity: Math.min(d.remainingCapacity, v) }) }} /></div>
                  <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">ظرفیت باقی‌مانده</Label>
                    <Input type="number" min={0} max={d.totalCapacity} value={d.remainingCapacity} onChange={(e) => patch(d.key, { remainingCapacity: Math.max(0, Math.min(d.totalCapacity, Number(e.target.value))) })} /></div>
                  <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">وضعیت</Label>
                    <Select value={d.status} onChange={(e) => patch(d.key, { status: e.target.value })}>
                      <option value="ACTIVE">فعال</option><option value="FULL">تکمیل</option><option value="CANCELLED">لغو</option>
                    </Select></div>
                </div>

                {canAdjust && openAdj === d.key && target && (
                  <div className="mt-4 rounded-md border border-primary/30 bg-primary/5 p-3">
                    <div className="mb-3 w-72 space-y-1.5">
                      <Label className="text-xs font-bold text-muted-foreground">واحد قیمتی یا بخش مورد نظر</Label>
                      <Select value={selId} onChange={(e) => setAdjTarget((s) => ({ ...s, [d.key]: e.target.value }))}>
                        {targets.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                      </Select>
                    </div>
                    {curs.map((cur) => (
                      <div key={cur} className="mb-3">
                        <p className="mb-2 text-xs font-bold text-primary">{currencyLabel(cur)} — اختلاف نسبت به نرخ پایه (مثبت یا منفی)</p>
                        <div className="grid gap-3 md:grid-cols-5">
                          {RATE_TYPES.map((rt) => {
                            const base = target.prices[cur]?.[rt.field] ?? 0
                            const delta = getDelta(d, target, cur, rt.key)
                            return (
                              <div key={rt.key} className="space-y-1">
                                <Label className="text-[11px] font-bold text-muted-foreground">{rt.label}</Label>
                                <Input type="number" dir="ltr" value={delta} onChange={(e) => setDelta(d, target, cur, rt.key, Number(e.target.value))} />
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
