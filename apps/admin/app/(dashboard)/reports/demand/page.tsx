"use client"

import { useEffect, useState } from "react"
import { Inbox, CheckCircle2, TrendingUp, Plane, Hotel, MapPin, Sparkles } from "lucide-react"
import { Panel } from "@/components/dashboard/panel"
import { StatCard } from "@/components/dashboard/stat-card"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"
import { leadTypeMap, leadStatusMap } from "@/lib/admin-leads"
import { faNum } from "@/lib/jalali"
import { apiError } from "@/lib/tours-api"

interface Row { name: string; count: number }
interface Demand {
  total: number; converted: number; conversionRate: number
  byType: Row[]; byStatus: Row[]; flightRoutes: Row[]; hotelTargets: Row[]
}

function RankTable({ rows, empty }: { rows: Row[]; empty: string }) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>
  const max = Math.max(...rows.map((r) => r.count), 1)
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.name} className="flex items-center gap-3">
          <span className="w-40 shrink-0 truncate text-sm font-medium text-foreground" title={r.name}>{r.name}</span>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(6, (r.count / max) * 100)}%` }} />
          </div>
          <span className="w-10 shrink-0 text-end text-sm font-bold text-foreground">{faNum(r.count)}</span>
        </div>
      ))}
    </div>
  )
}

export default function DemandRadarPage() {
  const { toast } = useToast()
  const [d, setD] = useState<Demand | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    api.get("/admin/reports/demand")
      .then((r) => { if (alive) setD(r.data?.data ?? null) })
      .catch((e) => { if (alive) toast({ variant: "destructive", title: "خطا در دریافت رادار تقاضا", description: apiError(e) }) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Skeleton className="h-96 w-full rounded-lg" />
  if (!d) return <div className="rounded-lg border border-border bg-card p-16 text-center text-muted-foreground">داده‌ای نیست</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">رادار تقاضا</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          هر جستجو/استعلام یک سیگنال تقاضاست — حتی وقتی موجودی نداریم. از این داده برای ساخت تور دستی بعدی و مذاکره با تأمین‌کننده استفاده کن.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="کل درخواست‌ها" value={faNum(d.total)} icon={Inbox} accent="blue" />
        <StatCard title="تبدیل به پرداخت" value={faNum(d.converted)} icon={CheckCircle2} accent="gray" />
        <StatCard title="نرخ تبدیل" value={`${faNum(d.conversionRate)}٪`} icon={TrendingUp} accent="blue" />
        <StatCard title="مسیرهای پرواز" value={faNum(d.flightRoutes.length)} icon={Plane} accent="gray" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="مسیرهای پرواز پرتقاضا" description="استعلام‌های FLIGHT_QUERY به تفکیک مسیر">
          <RankTable rows={d.flightRoutes} empty="هنوز استعلام پروازی ثبت نشده" />
        </Panel>
        <Panel title="هتل‌های پرتقاضا" description="استعلام‌های HOTEL_QUERY به تفکیک هتل/شهر">
          <RankTable rows={d.hotelTargets} empty="هنوز استعلام هتلی ثبت نشده" />
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="به تفکیک نوع درخواست">
          <RankTable rows={d.byType.map((r) => ({ name: leadTypeMap[r.name] ?? r.name, count: r.count }))} empty="—" />
        </Panel>
        <Panel title="قیف وضعیت">
          <RankTable rows={d.byStatus.map((r) => ({ name: (leadStatusMap as any)[r.name]?.label ?? r.name, count: r.count }))} empty="—" />
        </Panel>
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-xs leading-6 text-foreground">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          <b>قدم بعدی درآمد:</b> مسیرهایی که در «مسیرهای پرواز پرتقاضا» بالا هستند ولی تور فعال ندارند را به تور دستی تبدیل کن
          (<MapPin className="inline h-3 w-3" /> مقصد جدید در ادمین تورها) یا برای همان مسیر با چارترکننده مذاکره کن.
          هتل‌های پرتقاضا را نیز به کاتالوگ اضافه کن (<Hotel className="inline h-3 w-3" />).
        </span>
      </div>
    </div>
  )
}
