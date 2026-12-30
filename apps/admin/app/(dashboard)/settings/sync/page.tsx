"use client"

import { useCallback, useEffect, useState } from "react"
import { CheckCircle2, Globe, RefreshCw, XCircle } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/dashboard/panel"
import { useToast } from "@/hooks/use-toast"
import { faNum } from "@/lib/jalali"
import api from "@/lib/api"

interface SyncStatus {
  wpApiUrl: string
  wpReachable: boolean
  hotels: { total: number; published: number }
  lastSyncedAt: string | null
  logs: Array<{ id: string; wpPostId: number; eventType: string; status: string; errorMessage: string | null; processedAt: string }>
}

export default function SyncPage() {
  const { toast } = useToast()
  const [status, setStatus] = useState<SyncStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get("/admin/wordpress/status")
      setStatus(res.data?.data ?? null)
    } catch {
      setStatus(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const runSync = async () => {
    setSyncing(true)
    try {
      const res = await api.post("/admin/wordpress/sync")
      const d = res.data?.data
      toast({
        title: "همگام‌سازی انجام شد",
        description: `${faNum(d?.processed ?? 0)} رکورد پردازش شد${d?.failed ? `، ${faNum(d.failed)} خطا` : ""}`,
      })
      await load()
    } catch (e: any) {
      toast({ title: "همگام‌سازی ناموفق", description: e?.response?.data?.message || "اتصال به وردپرس/بک‌اند را بررسی کنید", variant: "destructive" })
    } finally {
      setSyncing(false)
    }
  }

  const online = !!status?.wpReachable

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">همگام‌سازی وردپرس</h1>
        <p className="mt-1 text-sm text-muted-foreground">دریافت هتل‌ها از وردپرس به بک‌اند (وب‌هوک خودکار + cron پشتیبان + همگام‌سازی دستی)</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="وضعیت اتصال" className="lg:col-span-2">
          {loading ? (
            <p className="text-sm text-muted-foreground">در حال بررسی...</p>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
                <Globe className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">
                  {online ? "اتصال برقرار است" : "اتصال برقرار نیست"}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground" dir="ltr">{status?.wpApiUrl}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  آخرین همگام‌سازی: {status?.lastSyncedAt ? new Date(status.lastSyncedAt).toLocaleString("fa-IR") : "—"}
                </p>
              </div>
              <div className="text-left">
                <p className="text-xs text-muted-foreground">هتل‌ها در بک‌اند</p>
                <p className="text-lg font-black text-foreground">
                  {faNum(status?.hotels.total ?? 0)} <span className="text-xs font-bold text-muted-foreground">({faNum(status?.hotels.published ?? 0)} منتشرشده)</span>
                </p>
              </div>
              <Badge variant={online ? "success" : "secondary"}>{online ? "آنلاین" : "آفلاین"}</Badge>
            </div>
          )}
        </Panel>

        <Panel title="عملیات">
          <Button onClick={runSync} disabled={syncing || loading}
            className="h-12 w-full rounded-sm bg-primary text-sm font-bold text-primary-foreground hover:bg-primary-dark">
            {syncing
              ? (<><RefreshCw className="ml-2 h-4 w-4 animate-spin" />در حال همگام‌سازی...</>)
              : (<><RefreshCw className="ml-2 h-4 w-4" />همگام‌سازی کامل</>)}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">همهٔ هتل‌ها، ویزاها و کشتی/قطارها را از وردپرس دریافت و در بک‌اند ثبت/بروزرسانی می‌کند.</p>
        </Panel>
      </div>

      <Panel title="تاریخچه همگام‌سازی" description="آخرین رویدادهای واقعی وب‌هوک">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-right text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-3 font-medium">زمان</th>
                <th className="py-3 font-medium">پست وردپرس</th>
                <th className="py-3 font-medium">رویداد</th>
                <th className="py-3 font-medium">وضعیت</th>
                <th className="py-3 font-medium">خطا</th>
              </tr>
            </thead>
            <tbody>
              {(status?.logs ?? []).map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0">
                  <td className="py-3 text-muted-foreground">{new Date(l.processedAt).toLocaleString("fa-IR")}</td>
                  <td className="py-3 tabular-nums text-muted-foreground">{faNum(l.wpPostId)}</td>
                  <td className="py-3 font-bold text-foreground">{l.eventType}</td>
                  <td className="py-3">
                    {l.status === "SUCCESS" ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-primary"><CheckCircle2 className="h-4 w-4" />موفق</span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-bold text-danger"><XCircle className="h-4 w-4" />ناموفق</span>
                    )}
                  </td>
                  <td className="py-3 max-w-[240px] truncate text-xs text-muted-foreground" dir="ltr">{l.errorMessage || "—"}</td>
                </tr>
              ))}
              {!loading && (status?.logs?.length ?? 0) === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-sm text-muted-foreground">هنوز رویدادی ثبت نشده — یک هتل را در وردپرس ذخیره کن یا «همگام‌سازی کامل» را بزن.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}