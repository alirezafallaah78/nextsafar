"use client"

import { useEffect, useMemo, useState } from "react"
import { Activity, Download, RefreshCw, Search, ShieldAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { StatCard } from "@/components/dashboard/stat-card"
import { Skeleton } from "@/components/ui/skeleton"
import { actionMap, entityMap, getLogStats, listOperationLogs, type OperationLog } from "@/lib/admin-logs"
import { exportToCSV } from "@/lib/admin-reports"
import { faNum } from "@/lib/jalali"

export default function OperationLogsPage() {
  const [mounted, setMounted] = useState(false)
  const [logs, setLogs] = useState<OperationLog[]>([])
  const [query, setQuery] = useState("")
  const [actionFilter, setActionFilter] = useState("all")
  const [entityFilter, setEntityFilter] = useState("all")

  const refresh = () => setLogs(listOperationLogs())
  useEffect(() => { refresh(); setMounted(true) }, [])

  const filtered = useMemo(() => logs.filter((l) => {
    const q = query.trim()
    const matchQ = !q || l.description.includes(q) || (l.entityLabel || "").includes(q) || l.userName.includes(q)
    const matchA = actionFilter === "all" || l.action === actionFilter
    const matchE = entityFilter === "all" || l.entity === entityFilter
    return matchQ && matchA && matchE
  }), [logs, query, actionFilter, entityFilter])

  const stats = getLogStats()

  const exportCsv = () => {
    exportToCSV(
      ["زمان", "کاربر", "عملیات", "موجودیت", "شناسه", "شرح", "IP"],
      filtered.map((l) => [l.createdAt, l.userName, actionMap[l.action]?.label ?? l.action, entityMap[l.entity] ?? l.entity, l.entityId || "-", l.description, l.ipAddress || "-"]),
      "operation-logs"
    )
  }

  if (!mounted) {
    return <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">لاگ عملیات</h1>
        <p className="mt-1 text-sm text-muted-foreground">Audit Trail — ثبت تمام عملیات ادمین‌ها</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <StatCard title="کل عملیات" value={faNum(stats.totalOperations)} icon={Activity} accent="blue" />
        <StatCard title="عملیات امروز" value={faNum(stats.todayOperations)} icon={RefreshCw} accent="gray" />
        <StatCard title="عملیات حساس (حذف)" value={faNum(stats.criticalOps)} icon={ShieldAlert} accent="gray" />
      </div>

      <Panel
        title="لیست عملیات"
        description={`${faNum(filtered.length)} مورد`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="جستجو: شرح، کاربر، موجودیت..." value={query} onChange={(e) => setQuery(e.target.value)} className="h-10 w-56 rounded-md pr-10" />
            </div>
            <Select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="h-10 w-36">
              <option value="all">همه عملیات</option>
              {Object.entries(actionMap).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
            <Select value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)} className="h-10 w-36">
              <option value="all">همه موجودیت‌ها</option>
              {Object.entries(entityMap).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Button variant="outline" size="sm" onClick={exportCsv} className="h-10 rounded-sm">
              <Download className="ml-1 h-4 w-4" />CSV
            </Button>
            <Button variant="ghost" size="icon" onClick={refresh} aria-label="بروزرسانی"><RefreshCw className="h-4 w-4" /></Button>
          </div>
        }
      >
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">لاگی یافت نشد.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-right text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-3 font-medium">عملیات</th>
                  <th className="py-3 font-medium">موجودیت</th>
                  <th className="py-3 font-medium">کاربر</th>
                  <th className="py-3 font-medium">شرح</th>
                  <th className="py-3 font-medium">زمان</th>
                  <th className="py-3 font-medium">IP</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                    <td className="py-3 px-4">
                      <span className={`whitespace-nowrap rounded-sm px-2 py-1 text-[11px] font-bold ${actionMap[l.action]?.color ?? "bg-muted text-muted-foreground"}`}>
                        {actionMap[l.action]?.icon} {actionMap[l.action]?.label ?? l.action}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-foreground">{entityMap[l.entity] ?? l.entity}</p>
                      {l.entityLabel && <p className="text-xs text-muted-foreground">{l.entityLabel}</p>}
                    </td>
                    <td className="py-3 px-4 text-foreground">{l.userName}</td>
                    <td className="max-w-[320px] py-3 px-4 text-xs text-muted-foreground">{l.description}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-muted-foreground">{l.createdAt}</td>
                    <td className="py-3 px-4 font-mono text-xs text-muted-foreground" dir="ltr">{l.ipAddress || "—"}</td>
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
