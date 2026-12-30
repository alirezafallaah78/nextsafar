"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CalendarDays, MapPin, Plane } from "lucide-react"

import { Panel } from "./panel"
import { Skeleton } from "@/components/ui/skeleton"
import { faNum } from "@/lib/jalali"
import { cn } from "@/lib/utils"
import { currencyLabels, listToursApi, type AdminTourListItem } from "@/lib/tours-api"
import { useAdminSiteCurrency } from "@/lib/site-currency"
import { adminTourMoney } from "@/lib/money"

interface UpcomingItem {
  tourId: string
  title: string
  destLabel: string
  startDate: string
  remaining: number
  total: number
  price: number
  currency: string
  currencyCode: string
}

function formatDateSafe(iso?: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso)
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("fa-IR")
}

export function UpcomingTours({ className }: { className?: string }) {
  const [items, setItems] = useState<UpcomingItem[]>([])
  const [loading, setLoading] = useState(true)
  const { unit } = useAdminSiteCurrency()

  useEffect(() => {
    ;(async () => {
      try {
        const tours: AdminTourListItem[] = await listToursApi({ limit: 100 })
        const now = Date.now()
        const flat: UpcomingItem[] = []
        for (const t of tours) {
          const destLabel = t.destination
            ? [t.destination.parent?.name, t.destination.name].filter(Boolean).join("، ")
            : "—"
          for (const d of t.dates ?? []) {
            if (d.status !== "ACTIVE") continue
            if (new Date(d.startDate).getTime() < now) continue
            flat.push({
              tourId: t.id,
              title: t.title,
              destLabel,
              startDate: d.startDate,
              remaining: d.remainingCapacity,
              total: d.totalCapacity,
              price: d.adultPrice,
              currency: currencyLabels[t.primaryCurrency] ?? t.primaryCurrency,
              currencyCode: t.primaryCurrency,
            })
          }
        }
        flat.sort((a, b) => a.startDate.localeCompare(b.startDate))
        setItems(flat.slice(0, 5))
      } catch {
        setItems([])
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  return (
    <Panel title="نزدیک‌ترین حرکت‌ها" description="تاریخ‌های فعال پیش‌روی تورها" className={className}>
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-md" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="py-10 text-center">
          <Plane className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">حرکت فعالی در پیش نیست.</p>
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {items.map((x, i) => (
            <Link
              key={`${x.tourId}-${x.startDate}-${i}`}
              href={`/tours/${x.tourId}/edit`}
              className="flex items-center justify-between gap-3 p-3 rounded-md transition hover:bg-muted/40"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{x.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{x.destLabel}</span>
                  <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{formatDateSafe(x.startDate)}</span>
                </div>
              </div>
              <div className="shrink-0 text-left">
                <p className={cn("text-sm font-black tabular-nums", x.price > 0 ? "text-primary" : "text-muted-foreground")}>
                  {x.price > 0 ? `${faNum(adminTourMoney(x.price, x.currencyCode, unit).amount)} ${adminTourMoney(x.price, x.currencyCode, unit).label}` : "استعلامی"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  ظرفیت: {faNum(x.remaining)} / {faNum(x.total)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </Panel>
  )
}

export default UpcomingTours