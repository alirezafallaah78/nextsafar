"use client"

import { Plus, Trash2, Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { Badge } from "@/components/ui/badge"
import { DatePicker } from "@/components/ui/date-picker"
import { faNum } from "@/lib/jalali"
import { priceUnits, type TourFormV2, type FormDate } from "@/lib/tour-form"

interface StepDatesProps {
  data: TourFormV2
  onChange: (data: TourFormV2) => void
}

const pad2 = (n: number) => String(n).padStart(2, "0")
const localIso = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
/** حداقل تاریخ رفت = امروز + ۶ روز (امروز و ۵ روز آینده غیرفعال) */
const minDepartureIso = () => { const d = new Date(); d.setDate(d.getDate() + 6); return localIso(d) }
const nightsBetween = (a: string, b: string) => {
  if (!a || !b) return null
  const n = Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000)
  return Number.isFinite(n) && n > 0 ? n : null
}

export function StepDates({ data, onChange }: StepDatesProps) {
  const dates = data.dates ?? []
  const minDep = minDepartureIso()

  const addDate = () => {
    const newDate: FormDate = { key: `date-${Date.now()}`, startDate: "", endDate: "", totalCapacity: 20, remainingCapacity: 20, status: "ACTIVE", adjustments: [] }
    onChange({ ...data, dates: [...dates, newDate] })
  }
  const updateDate = (index: number, updates: Partial<FormDate>) => {
    const next = [...dates]
    next[index] = { ...next[index], ...updates }
    onChange({ ...data, dates: next })
  }
  const removeDate = (index: number) => onChange({ ...data, dates: dates.filter((_, i) => i !== index) })

  return (
    <Panel
      title="تاریخ‌های حرکت"
      description={`تاریخ رفت و برگشت تور — حداقل تاریخ رفت ${faNum(6)} روز آینده است. تقویم شمسی/میلادی قابل سوئیچ است.`}
      action={<Button onClick={addDate} size="sm"><Plus className="w-4 h-4 ml-2" />افزودن تاریخ</Button>}
    >
      {dates.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>هنوز تاریخی اضافه نشده</p>
          <p className="text-sm mt-2">روی «افزودن تاریخ» کلیک کنید</p>
        </div>
      ) : (
        <div className="space-y-6">
          {dates.map((date, index) => {
            const nights = nightsBetween(date.startDate, date.endDate)
            return (
              <div key={date.key} className="border border-border rounded-lg p-4 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="font-mono">تاریخ {faNum(index + 1)}</Badge>
                    {nights !== null && <Badge variant="secondary">{faNum(nights)} شب</Badge>}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => removeDate(index)} className="text-destructive hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>تاریخ رفت</Label>
                    <DatePicker value={date.startDate} minDate={minDep} onChange={(v) => updateDate(index, { startDate: v })} placeholder="انتخاب تاریخ رفت" />
                  </div>
                  <div className="space-y-2">
                    <Label>تاریخ برگشت</Label>
                    <DatePicker value={date.endDate} minDate={date.startDate || minDep} onChange={(v) => updateDate(index, { endDate: v })} placeholder="انتخاب تاریخ برگشت" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>ظرفیت کل (نفر)</Label>
                    <Input type="number" min={1} value={date.totalCapacity}
                      onChange={(e) => { const v = parseInt(e.target.value) || 1; updateDate(index, { totalCapacity: v, remainingCapacity: Math.min(v, date.remainingCapacity) }) }} />
                  </div>
                  <div className="space-y-2">
                    <Label>ظرفیت باقی‌مانده</Label>
                    <Input type="number" min={0} max={date.totalCapacity} value={date.remainingCapacity}
                      onChange={(e) => updateDate(index, { remainingCapacity: Math.max(0, Math.min(date.totalCapacity, parseInt(e.target.value) || 0)) })} />
                  </div>
                  <div className="space-y-2">
                    <Label>وضعیت</Label>
                    <Select value={date.status} onChange={(e) => updateDate(index, { status: e.target.value })}>
                      <option value="ACTIVE">فعال</option>
                      <option value="INACTIVE">غیرفعال</option>
                      <option value="FULL">تکمیل ظرفیت</option>
                    </Select>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Panel>
  )
}
