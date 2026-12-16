"use client"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { RefreshCw } from "lucide-react"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { getFleet, type CabinType } from "@/lib/fleet-api"

type Catalog = { kind: "SHIP" | "TRAIN"; items: CabinType[] }
const cache = new Map<string, Catalog>()
const inflight = new Map<string, Promise<Catalog>>()

function fetchCatalog(vehicleId: string, bust = false): Promise<Catalog> {
  if (!bust) {
    const hit = cache.get(vehicleId)
    if (hit) return Promise.resolve(hit)
    const running = inflight.get(vehicleId)
    if (running) return running
  }
  const p = getFleet(vehicleId)
    .then((v) => {
      const cat: Catalog = { kind: v.kind, items: v.cabinTypes ?? [] }
      cache.set(vehicleId, cat)
      inflight.delete(vehicleId)
      return cat
    })
    .catch((e) => { inflight.delete(vehicleId); throw e })
  inflight.set(vehicleId, p)
  return p
}

export function CabinTypeSelect({ vehicleId, value, onPick }: {
  vehicleId?: string | null
  value?: string | null
  onPick: (t: CabinType) => void
}) {
  const [cat, setCat] = useState<Catalog | null>(() => (vehicleId ? cache.get(vehicleId) ?? null : null))
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState("")

  const pull = useCallback((bust = false) => {
    if (!vehicleId) { setCat(null); return }
    setLoading(true); setErr("")
    fetchCatalog(vehicleId, bust)
      .then((c) => setCat(c))
      .catch(() => setErr("خطا در بارگذاری تایپ‌ها"))
      .finally(() => setLoading(false))
  }, [vehicleId])

  useEffect(() => { pull() }, [pull])

  if (!vehicleId) {
    return <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">ابتدا کشتی/قطار تور را انتخاب کنید.</p>
  }

  const items = cat?.items ?? []
  const href = cat?.kind === "TRAIN" ? "/tours/trains" : "/tours/ships"
  const missing = !!value && !items.some((x) => x.id === value)

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Select
          className="flex-1"
          value={value ?? ""}
          disabled={loading || items.length === 0}
          onChange={(e) => { const t = items.find((x) => x.id === e.target.value); if (t) onPick(t) }}
        >
          <option value="">{loading ? "در حال بارگذاری..." : items.length ? "— انتخاب تایپ —" : "تایپی تعریف نشده"}</option>
          {missing && <option value={value as string}>تایپ حذف‌شده</option>}
          {items.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}{x.code ? ` (${x.code})` : ""}{x.maxOccupancy ? ` — ${x.maxOccupancy} نفر` : ""}
            </option>
          ))}
        </Select>
        <Button type="button" variant="outline" size="icon" title="بارگذاری مجدد لیست" disabled={loading} onClick={() => pull(true)}>
          <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
        </Button>
      </div>
      {err && <p className="text-xs text-destructive">{err}</p>}
      {!loading && !err && items.length === 0 && (
        <p className="text-xs text-muted-foreground">
          برای این وسیله تایپی ثبت نشده —{" "}
          <Link href={href} className="text-primary underline">اینجا تعریف کنید</Link>.
        </p>
      )}
    </div>
  )
}
