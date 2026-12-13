"use client"

import { useEffect, useMemo, useState } from "react"
import { BedDouble, ExternalLink, MapPin, RefreshCw, Search, Star } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { hotelStatusMap, listAdminHotels, wpEditUrl, type AdminHotelRecord } from "@/lib/admin-hotels"
import { faNum } from "@/lib/jalali"

function Stars({ count }: { count: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={i < count ? "h-3.5 w-3.5 fill-primary text-primary" : "h-3.5 w-3.5 text-border"} />
      ))}
    </span>
  )
}

export default function HotelsPage() {
  const { toast } = useToast()
  const [hotels, setHotels] = useState<AdminHotelRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  const refresh = async () => {
    setLoading(true)
    try {
      setHotels(await listAdminHotels())
    } catch {
      toast({ title: "خطا در دریافت هتل‌ها", description: "اتصال به بک‌اند را بررسی کنید", variant: "destructive" })
      setHotels([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  const filtered = useMemo(() => {
    const q = query.trim()
    return hotels.filter((h) => {
      const matchQ = !q || h.name.includes(q) || h.slug.includes(q) || (h.city ?? "").includes(q)
      const matchStatus = statusFilter === "all" || h.publishStatus === statusFilter
      return matchQ && matchStatus
    })
  }, [hotels, query, statusFilter])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">هتل‌ها</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {faNum(hotels.length)} هتل — همه داده‌ها از وردپرس همگام‌سازی می‌شوند
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={refresh} disabled={loading} className="rounded-sm">
            <RefreshCw className={`ml-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> بروزرسانی
          </Button>
          <Button asChild className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark">
            <a href="/settings/sync">همگام‌سازی وردپرس</a>
          </Button>
        </div>
      </div>

      <Panel>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی نام، اسلاگ یا شهر..." className="pr-9" />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-[200px]">
            <option value="all">همه وضعیت‌ها</option>
            <option value="PUBLISHED">منتشرشده</option>
            <option value="DRAFT">پیش‌نویس</option>
            <option value="INACTIVE">غیرفعال</option>
            <option value="REMOVED_FROM_WORDPRESS">حذف‌شده از وردپرس</option>
          </Select>
        </div>

        {loading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <BedDouble className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
            <p className="text-sm font-bold text-foreground">هتلی یافت نشد</p>
            <p className="mt-1 text-xs text-muted-foreground">
              هتل‌ها را در وردپرس منتشر کن، سپس از صفحه «همگام‌سازی» دکمه «همگام‌سازی اکنون» را بزن.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="pb-3 font-medium">هتل</th>
                  <th className="pb-3 font-medium">موقعیت</th>
                  <th className="pb-3 font-medium">ستاره</th>
                  <th className="pb-3 font-medium">وضعیت</th>
                  <th className="pb-3 font-medium">آخرین همگام‌سازی</th>
                  <th className="pb-3 font-medium">منبع</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((h) => {
                  const st = hotelStatusMap[h.publishStatus] ?? { label: h.publishStatus, variant: "outline" as const }
                  const wpUrl = wpEditUrl(h.wpPostId)
                  return (
                    <tr key={h.id} className="border-b border-border last:border-0">
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          {h.featuredImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={h.featuredImage} alt="" className="h-10 w-14 rounded-md object-cover" />
                          ) : (
                            <div className="flex h-10 w-14 items-center justify-center rounded-md bg-muted"><BedDouble className="h-4 w-4 text-muted-foreground" /></div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-foreground">{h.name}</p>
                            <p className="text-xs text-muted-foreground" dir="ltr">{h.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{[h.city, h.country].filter(Boolean).join("، ") || "—"}</span>
                      </td>
                      <td className="py-3"><Stars count={h.stars ?? 0} /></td>
                      <td className="py-3"><Badge variant={st.variant}>{st.label}</Badge></td>
                      <td className="py-3 text-xs text-muted-foreground">
                        {h.lastSyncedAt ? new Date(h.lastSyncedAt).toLocaleString("fa-IR") : "—"}
                      </td>
                      <td className="py-3">
                        {wpUrl ? (
                          <a href={wpUrl} target="_blank" rel="noopener noreferrer"
                             className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">
                            ویرایش در وردپرس <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : "—"}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}