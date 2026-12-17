// apps/web/src/components/shared/filters/DateRangeFilter.tsx
"use client"

import { Calendar } from "lucide-react"

interface Props {
  value: [Date | null, Date | null]
  onChange: (value: [Date | null, Date | null]) => void
}

export default function DateRangeFilter({ value, onChange }: Props) {
  const [startDate, endDate] = value

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <label className="text-xs font-medium text-text">از تاریخ</label>
        <div className="relative">
          <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="date"
            value={startDate ? startDate.toISOString().split("T")[0] : ""}
            onChange={(e) => {
              const date = e.target.value ? new Date(e.target.value) : null
              onChange([date, endDate])
            }}
            className="w-full pr-10 pl-3 py-2 text-sm rounded-lg border border-border bg-bg-sec focus:border-primary focus:outline-none"
          />
        </div>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-medium text-text">تا تاریخ</label>
        <div className="relative">
          <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="date"
            value={endDate ? endDate.toISOString().split("T")[0] : ""}
            onChange={(e) => {
              const date = e.target.value ? new Date(e.target.value) : null
              onChange([startDate, date])
            }}
            className="w-full pr-10 pl-3 py-2 text-sm rounded-lg border border-border bg-bg-sec focus:border-primary focus:outline-none"
          />
        </div>
      </div>
    </div>
  )
}