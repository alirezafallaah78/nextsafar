"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Search, Ship, Train, X } from "lucide-react"
import api from "@/lib/api"
import type { Vehicle } from "@/lib/tours-api"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"

interface Props {
  open: boolean
  onClose: () => void
  onPick: (v: Vehicle) => void
  excludeId?: string | null
  kind?: "SHIP" | "TRAIN"
  title?: string
}

export function VehiclePicker({ open, onClose, onPick, excludeId, kind, title }: Props) {
  const [items, setItems] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState("")

  useEffect(() => {
    if (!open) return
    let alive = true
    setLoading(true)
    api.get("/admin/fleet/vehicles", { params: { limit: 200 } })
      .then((r) => { if (alive) setItems(r.data?.data ?? []) })
      .catch(() => { if (alive) setItems([]) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [open])

  if (!open) return null
  const list = items.filter((v) =>
    (!kind || v.kind === kind) && v.id !== excludeId &&
    (!q.trim() || v.name.includes(q.trim()) || (v.operator ?? "").includes(q.trim()))
  )

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-border bg-card shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border p-4">
          <h3 className="font-bold text-foreground">{title ?? (kind === "TRAIN" ? "انتخاب قطار" : "انتخاب کشتی")}</h3>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="جستجوی نام / اپراتور..." value={q} onChange={(e) => setQ(e.target.value)} className="pr-10" />
          </div>
          <div className="max-h-[360px] overflow-y-auto space-y-2">
            {loading ? (
              <p className="py-10 text-center text-sm text-muted-foreground">در حال بارگذاری...</p>
            ) : list.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">وسیله‌ای یافت نشد — ابتدا از بخش «ناوگان» اضافه کنید.</p>
            ) : (
              list.map((v) => (
                <button key={v.id} type="button" onClick={() => { onPick(v); onClose() }}
                  className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-right transition hover:border-primary/50 hover:bg-primary/5">
                  {v.featuredImage ? <img src={v.featuredImage} alt="" className="h-12 w-16 rounded object-cover" />
                    : v.kind === "SHIP" ? <Ship className="h-10 w-10 text-muted-foreground" /> : <Train className="h-10 w-10 text-muted-foreground" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-foreground">{v.name}</span>
                    <span className="block text-xs text-muted-foreground">{v.operator ?? ""}</span>
                  </span>
                  <Badge variant="secondary">{v.kind === "SHIP" ? "کشتی" : "قطار"}</Badge>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
