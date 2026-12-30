"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { CalendarDays, FolderTree, MapPin, Pencil, Plus, RefreshCw, Search, Trash2, Users } from "lucide-react"

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { faNum } from "@/lib/jalali"
import { useAdminSiteCurrency } from "@/lib/site-currency"
import { adminTourMoney } from "@/lib/money"
import {
  apiError, currencyLabels, deleteTourApi, listToursApi, tourStatusMap,
  type AdminTourListItem,
} from "@/lib/tours-api"

export default function ToursPage() {
  const { toast } = useToast()
  const { unit } = useAdminSiteCurrency()
  const [tours, setTours] = useState<AdminTourListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [deleteTarget, setDeleteTarget] = useState<AdminTourListItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setTours(await listToursApi({ search: query, status: statusFilter }))
    } catch (e) {
      toast({ title: "خطا در دریافت تورها", description: apiError(e), variant: "destructive" })
      setTours([])
    } finally {
      setLoading(false)
    }
  }, [query, statusFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(refresh, query ? 350 : 0)
    return () => clearTimeout(t)
  }, [refresh, query])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteTourApi(deleteTarget.id)
      toast({ title: "تور حذف شد", description: `«${deleteTarget.title}» حذف شد` })
      setDeleteTarget(null)
      refresh()
    } catch (e) {
      toast({ title: "حذف ناموفق", description: apiError(e), variant: "destructive" })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">تورها</h1>
          <p className="mt-1 text-sm text-muted-foreground">مدیریت تورها، تاریخ‌ها، هتل‌ها و نرخ‌ها — داده واقعی از بک‌اند</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" className="rounded-sm">
            <Link href="/tours/taxonomies"><FolderTree className="ml-2 h-4 w-4" />دسته‌بندی‌ها و مقاصد</Link>
          </Button>
          <Button asChild className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark">
            <Link href="/tours/new"><Plus className="ml-2 h-4 w-4" />تور جدید</Link>
          </Button>
        </div>
      </div>

      <Panel
        title="لیست تورها"
        description={`${faNum(tours.length)} تور`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="جستجوی تور..." value={query} onChange={(e) => setQuery(e.target.value)} className="w-56 pr-10" />
            </div>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
              <option value="all">همه وضعیت‌ها</option>
              {Object.entries(tourStatusMap).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
            <Button variant="ghost" size="icon" onClick={refresh} aria-label="بروزرسانی">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        }
      >
        {loading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-md" />)}</div>
        ) : tours.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">توری یافت نشد. اولین تور را بسازید.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-right text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-3 font-medium">تور</th>
                  <th className="py-3 font-medium">مقصد</th>
                  <th className="py-3 font-medium">نزدیک‌ترین حرکت</th>
                  <th className="py-3 font-medium">ظرفیت</th>
                  <th className="py-3 font-medium">شروع قیمت</th>
                  <th className="py-3 font-medium">وضعیت</th>
                  <th className="py-3 font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {tours.map((tour) => {
                  const st = tourStatusMap[tour.status] ?? { label: tour.status, variant: "secondary" as const }
                  const d = tour.dates?.[0]
                  const percent = d && d.totalCapacity ? Math.round(((d.totalCapacity - d.remainingCapacity) / d.totalCapacity) * 100) : 0
                  const destLabel = tour.destination
                    ? [tour.destination.parent?.name, tour.destination.name].filter(Boolean).join("، ")
                    : "—"
                  return (
                    <tr key={tour.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                      <td className="py-4">
                        <Link href={`/tours/${tour.id}/edit`} className="font-bold text-foreground hover:text-primary-dark">{tour.title}</Link>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground" dir="ltr">{tour.slug}</p>
                        {tour.category && <Badge variant="outline" className="mt-1">{tour.category.name}</Badge>}
                      </td>
                      <td className="py-4">
                        <span className="flex items-center gap-1 text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{destLabel}</span>
                      </td>
                      <td className="py-4">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {d ? new Date(d.startDate).toLocaleDateString("fa-IR") : "بدون تاریخ"}
                        </span>
                      </td>
                      <td className="py-4">
                        {d ? (
                          <div className="w-28">
                            <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><Users className="h-3 w-3" />{faNum(d.totalCapacity - d.remainingCapacity)}</span>
                              <span>{faNum(d.totalCapacity)}</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                              <div className={`h-full rounded-full ${percent >= 100 ? "bg-destructive" : "bg-primary"}`} style={{ width: `${Math.min(100, percent)}%` }} />
                            </div>
                          </div>
                        ) : "—"}
                      </td>
                      <td className="py-4 font-semibold text-foreground">
                        {d && d.adultPrice > 0
                          ? `${faNum(adminTourMoney(d.adultPrice, tour.primaryCurrency, unit).amount)} ${adminTourMoney(d.adultPrice, tour.primaryCurrency, unit).label}`
                          : "استعلامی"}
                        {tour.secondaryCurrency && <span className="mr-1 text-xs text-muted-foreground">+ {tour.secondaryCurrency}</span>}
                      </td>
                      <td className="py-4">
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </td>
                      <td className="py-4">
                        <div className="flex items-center gap-1">
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10 hover:text-primary-dark">
                            <Link href={`/tours/${tour.id}/edit`}><Pencil className="h-4 w-4" /></Link>
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(tour)} className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف تور</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف «{deleteTarget?.title}» مطمئن هستید؟ تاریخ‌ها، نرخ‌ها و برنامه سفر نیز حذف می‌شوند. این عملیات قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); confirmDelete() }} disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {deleting ? "در حال حذف..." : "حذف تور"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}