"use client"

import { useEffect, useMemo, useState } from "react"
import { Download, LogIn, RefreshCw, Search, ShieldX } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { StatCard } from "@/components/dashboard/stat-card"
import { Skeleton } from "@/components/ui/skeleton"
import { listLoginLogs, type AdminLoginLog } from "@/lib/admin-logs"
import { exportToCSV } from "@/lib/admin-reports"
import { faNum } from "@/lib/jalali"

export default function AdminLoginLogsPage() {
  const [mounted, setMounted] = useState(false)
  const [logs, setLogs] = useState<AdminLoginLog[]>([])
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  const refresh = () => setLogs(listLoginLogs())
  useEffect(() => { refresh(); setMounted(true) }, [])

  const filtered = useMemo(() => logs.filter((l) => {
    const q = query.trim()
    const matchQ = !q || l.userName.includes(q) || l.mobile.includes(q) || l.ipAddress.includes(q)
    const matchS = statusFilter === "all" || l.status === statusFilter
    return matchQ && matchS
  }), [logs, query, statusFilter])

  const failed = logs.filter((l) => l.status === "failed").length

  const exportCsv = () => {
    exportToCSV(
      ["زمان", "کاربر", "موبایل", "نقش", "IP", "مرورگر", "موقعیت", "وضعیت", "علت شکست"],
      filtered.map((l) => [l.createdAt, l.userName, l.mobile, l.role, l.ipAddress, l.userAgent, l.location || "-", l.status === "success" ? "موفق" : "ناموفق", l.failedReason || "-"]),
      "admin-login-logs"
    )
  }

  if (!mounted) {
    return <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">لاگ ورود ادمین</h1>
        <p className="mt-1 text-sm text-muted-foreground">تاریخچه ورودهای موفق و ناموفق به پنل مدیریت</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <StatCard title="کل ورودها" value={faNum(logs.length)} icon={LogIn} accent="blue" />
        <StatCard title="ورود ناموفق" value={faNum(failed)} icon={ShieldX} accent="gray" />
      </div>

      <Panel
        title="لیست ورودها"
        description={`${faNum(filtered.length)} مورد`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="جستجو: نام، موبایل، IP..." value={query} onChange={(e) => setQuery(e.target.value)} className="h-10 w-56 rounded-md pr-10" />
            </div>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 w-36">
              <option value="all">همه</option>
              <option value="success">موفق</option>
              <option value="failed">ناموفق</option>
            </Select>
            <Button variant="outline" size="sm" onClick={exportCsv} className="h-10 rounded-sm"><Download className="ml-1 h-4 w-4" />CSV</Button>
            <Button variant="ghost" size="icon" onClick={refresh} aria-label="بروزرسانی"><RefreshCw className="h-4 w-4" /></Button>
          </div>
        }
      >
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">موردی یافت نشد.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-right text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-3 font-medium">کاربر</th>
                  <th className="py-3 font-medium">نقش</th>
                  <th className="py-3 font-medium">IP / موقعیت</th>
                  <th className="py-3 font-medium">مرورگر</th>
                  <th className="py-3 font-medium">وضعیت</th>
                  <th className="py-3 font-medium">زمان</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                    <td className="py-3 px-4">
                      <p className="font-bold text-foreground">{l.userName}</p>
                      <p className="font-mono text-xs text-muted-foreground" dir="ltr">{l.mobile}</p>
                    </td>
                    <td className="py-3 px-4 text-foreground">{l.role}</td>
                    <td className="py-3 px-4">
                      <p className="font-mono text-xs text-foreground" dir="ltr">{l.ipAddress}</p>
                      <p className="text-xs text-muted-foreground">{l.location || "—"}</p>
                    </td>
                    <td className="max-w-[200px] truncate py-3 px-4 text-xs text-muted-foreground" dir="ltr">{l.userAgent}</td>
                    <td className="py-3 px-4">
                      <Badge variant={l.status === "success" ? "success" : "destructive"}>
                        {l.status === "success" ? "موفق" : "ناموفق"}
                      </Badge>
                      {l.failedReason && <p className="mt-1 text-[11px] text-destructive">{l.failedReason}</p>}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-muted-foreground">{l.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
