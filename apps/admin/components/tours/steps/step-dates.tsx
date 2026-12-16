"use client"

import { Plus, Trash2, Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { Badge } from "@/components/ui/badge"
import { DatePicker } from "@/components/ui/date-picker"
import { faNum, calcNights } from "@/lib/jalali"
import type { TourCurrency } from "@/lib/tours-api"
import { RATE_TYPES, activeCurrencies, currencyLabel, priceUnits } from "@/lib/tour-form"
import type { TourFormV2, FormDate } from "@/lib/tour-form"

interface StepDatesProps {
  data: TourFormV2
  onChange: (data: TourFormV2) => void
}

export function StepDates({ data, onChange }: StepDatesProps) {
  const dates = data.dates ?? []
  const priceUnitCount = priceUnits(data).length

  const addDate = () => {
    const newDate: FormDate = {
      key: `date-${Date.now()}`,
      startDate: "",
      endDate: "",
      totalCapacity: 20,
      remainingCapacity: 20,
      status: "ACTIVE",
      adjustments: []
    }
    onChange({ ...data, dates: [...dates, newDate] })
  }

  const updateDate = (index: number, updates: Partial<FormDate>) => {
    const newDates = [...dates]
    newDates[index] = { ...newDates[index], ...updates }
    onChange({ ...data, dates: newDates })
  }

  const removeDate = (index: number) => {
    const newDates = dates.filter((_, i) => i !== index)
    onChange({ ...data, dates: newDates })
  }

  return (
    <Panel
      title="تاریخ‌های حرکت"
      description="تاریخ رفت و برگشت تور را تعریف کنید."
      action={
        <Button onClick={addDate} size="sm">
          <Plus className="w-4 h-4 mr-2" />
          افزودن تاریخ
        </Button>
      }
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
            const nights = date.startDate && date.endDate ? calcNights(date.startDate, date.endDate) : null
            
            return (
              <div key={date.key} className="border border-border rounded-lg p-4 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="font-mono">
                      تاریخ {faNum(index + 1)}
                    </Badge>
                    {nights !== null && nights > 0 && (
                      <Badge variant="secondary">
                        {faNum(nights)} شب
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeDate(index)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>تاریخ رفت</Label>
                    <DatePicker
                      value={date.startDate}
                      onChange={(value) => updateDate(index, { startDate: value })}
                      placeholder="۱۴۰۵/۰۱/۰۱"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>تاریخ برگشت</Label>
                    <DatePicker
                      value={date.endDate}
                      onChange={(value) => updateDate(index, { endDate: value })}
                      placeholder="۱۴۰۵/۰۱/۰۷"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>ظرفیت کل (نفر)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={date.totalCapacity}
                      onChange={(e) => updateDate(index, { 
                        totalCapacity: parseInt(e.target.value) || 1,
                        remainingCapacity: Math.min(parseInt(e.target.value) || 1, date.remainingCapacity)
                      })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>ظرفیت باقی‌مانده</Label>
                    <Input
                      type="number"
                      min={0}
                      max={date.totalCapacity}
                      value={date.remainingCapacity}
                      onChange={(e) => updateDate(index, { remainingCapacity: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>وضعیت</Label>
                    <Select
                      value={date.status}
                      onChange={(e) => updateDate(index, { status: e.target.value })}
                    >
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
