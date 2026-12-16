/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useCallback, useEffect, useState } from "react"
import { Pencil, Plus, Search, Ship, Star, Train, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/dashboard/panel"
import { faNum } from "@/lib/jalali"
import { deleteFleet, listFleet, type VehicleKind, type VehicleRecord } from "@/lib/fleet-api"
import { VehicleForm } from "./vehicle-form"

export function FleetManager({ kind }: { kind: VehicleKind }) {
  const isShip = kind === "SHIP"
  const [rows, setRows] = useState<VehicleRecord[]>([])
  const [q, setQ] = useState("")
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState<VehicleRecord | "new" | null>(null)
  const [err, setErr] = useState("")

  const load = useCallback(async () => {
    setLoading(true); setErr("")
    try { setRows(await listFleet(kind, q)) } catch (e: any) { setErr(e?.message ?? "خطا") } finally { setLoading(false) }
  }, [kind, q])

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t) }, [load])

  const remove = async (v: VehicleRecord) => {
    if (!window.confirm(`«${v.name}» حذف شود؟`)) return
    try { await deleteFleet(v.id); load() } catch (e: any) { setErr(e?.message ?? "خطا در حذف") }
  }

  if (editing) return <VehicleForm kind={kind} initial={editing === "new" ? null : editing} onSaved={() => { setEditing(null); load() }} onCancel={() => setEditing(null)} />

  return (
    <Panel title={isShip ? "کشتی‌های کروز" : "قطارها"} description={isShip ? "کاتالوگ کشتی‌ها برای تورهای کروز" : "کاتالوگ قطارها برای تورهای ریلی"}
      action={<Button onClick={() => setEditing("new")}><Plus className="ml-2 h-4 w-4" />{isShip ? "کشتی جدید" : "قطار جدید"}</Button>}>
      {err && <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{err}</div>}
      <div className="relative mb-4 max-w-sm">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو..." className="pr-10" />
      </div>
      {loading ? <p className="py-8 text-center text-sm text-muted-foreground">در حال بارگذاری...</p>
        : rows.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">موردی یافت نشد.</p>
        : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((v) => (
            <div key={v.id} className="rounded-lg border border-border bg-card p-4">
              <div className="mb-3 flex items-center gap-3">
                {v.featuredImage ? <img src={v.featuredImage} alt="" className="h-14 w-20 rounded object-cover" />
                  : <div className="flex h-14 w-20 items-center justify-center rounded bg-muted">{isShip ? <Ship className="h-6 w-6 text-muted-foreground" /> : <Train className="h-6 w-6 text-muted-foreground" />}</div>}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{v.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{v.nameEn ?? ""}</p>
                  <p className="text-xs text-muted-foreground">{v.operator ?? ""}</p>
                </div>
              </div>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                {!!v.stars && <span className="flex items-center gap-0.5"><Star className="h-3 w-3 fill-primary text-primary" />{faNum(v.stars)}</span>}
                <Badge variant="secondary">{faNum(v.cabinTypes?.length ?? 0)} تایپ</Badge>
                <Badge variant={v.isActive ? "success" : "warning"}>{v.isActive ? "فعال" : "غیرفعال"}</Badge>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditing(v)}><Pencil className="ml-1 h-3.5 w-3.5" />ویرایش</Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove(v)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  )
}
