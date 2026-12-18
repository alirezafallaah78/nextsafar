"use client"

import { Check, FileText, BedDouble, CalendarDays, Percent, Route, ConciergeBell } from "lucide-react"
import { cn } from "@/lib/utils"
import { faNum } from "@/lib/jalali"

export type TourTabId = "basic" | "hotels" | "dates" | "pricing" | "itinerary" | "services"

export const TOUR_TABS: { id: TourTabId; label: string; icon: any }[] = [
  { id: "basic", label: "اطلاعات پایه", icon: FileText },
  { id: "hotels", label: "هتل‌ها و نرخ‌ها", icon: BedDouble },
  { id: "dates", label: "تاریخ‌ها", icon: CalendarDays },
  { id: "pricing", label: "قیمت‌گذاری", icon: Percent },
  { id: "itinerary", label: "برنامه سفر", icon: Route },
  { id: "services", label: "خدمات", icon: ConciergeBell },
]

interface Props {
  active: TourTabId
  completed: Record<TourTabId, boolean>
  onChange: (id: TourTabId) => void
}

export function TourFormTabs({ active, completed, onChange }: Props) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-1 scrollbar-hide">
      {TOUR_TABS.map((t, i) => {
        const Icon = t.icon
        const isActive = active === t.id
        const done = completed[t.id]
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-sm px-3 py-2 text-xs font-bold transition-all md:text-sm",
              isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10px]",
              isActive ? "bg-primary-foreground/20" : done ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground")}>
              {done && !isActive ? <Check className="h-3 w-3" /> : faNum(i + 1)}
            </span>
            <Icon className="h-4 w-4" />
            <span className="whitespace-nowrap">{t.label}</span>
          </button>
        )
      })}
    </div>
  )
}