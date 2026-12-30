/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useEffect, useState } from "react"
import { BedDouble, Search, Star, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { faNum } from "@/lib/jalali"
import { listAdminHotels, type AdminHotelRecord } from "@/lib/admin-hotels"

interface Props {
  open: boolean
  onClose: () => void
  onPick: (h: AdminHotelRecord) => void
  excludeIds?: string[]
  multi?: boolean
  title?: string
}

export function HotelPicker({ open, onClose, onPick, excludeIds = [], multi = false, title }: Props) {
  const [q, setQ] = useState("")
  const [rows, setRows] = useState<AdminHotelRecord[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    const t = setTimeout(async () => {
      setBusy(true)
      try { setRows(await listAdminHotels({ search: q, status: "PUBLISHED" })) }
      catch { setRows([]) }
      finally { setBusy(false) }
    }, 300)
    return () => clearTimeout(t)
  }, [open, q])

  if (!open) return null

  return (
    <div className="mb-5 rounded-lg border border-primary/30 bg-primary/5 p-4">
      <div className="mb-3 flex items-center gap-2">
        {title && <span className="shrink-0 text-xs font-bold text-primary">{title}</span>}
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی نام، شهر یا اسلاگ هتل..." className="pr-10" />
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
      </div>
      <div className="max-h-72 space-y-1.5 overflow-y-auto">
        {busy ? <p className="py-4 text-center text-sm text-muted-foreground">در حال جستجو...</p>
          : rows.length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">هتلی یافت نشد (فقط هتل‌های منتشرشده وردپرس)</p>
          : rows.map((h) => {
            const dis = excludeIds.includes(h.id)
            return (
              <button key={h.id} type="button" disabled={dis}
                onClick={() => { onPick(h); if (!multi) onClose() }}
                className={`flex w-full items-center gap-3 rounded-md border p-2 text-right transition ${dis ? "border-border bg-muted/50 opacity-60" : "border-border bg-card hover:border-primary"}`}>
                {h.featuredImage
                  ? <img src={h.featuredImage} alt="" className="h-10 w-14 rounded object-cover" />
                  : <div className="flex h-10 w-14 items-center justify-center rounded bg-muted"><BedDouble className="h-4 w-4 text-muted-foreground" /></div>}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-foreground">{h.name}</p>
                  <p className="text-xs text-muted-foreground">{[h.city, h.country].filter(Boolean).join("، ") || "—"}</p>
                </div>
                {!!h.stars && <span className="flex items-center gap-0.5 text-xs text-muted-foreground"><Star className="h-3 w-3 fill-primary text-primary" />{faNum(h.stars)}</span>}
                <Badge variant={dis ? "secondary" : "success"}>{dis ? "انتخاب شده" : "انتخاب"}</Badge>
              </button>
            )
          })}
      </div>
    </div>
  )
}
