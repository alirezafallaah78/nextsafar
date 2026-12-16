/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"
import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { createCabinType, deleteCabinType, listCabinTypes, updateCabinType, type CabinType, type VehicleRecord } from "@/lib/fleet-api"

const SHIP_CATS = [
  { v: "INSIDE", l: "داخلی" }, { v: "OCEANVIEW", l: "پنجره‌دار" }, { v: "BALCONY", l: "بالکن‌دار" },
  { v: "SUITE", l: "سوئیت" }, { v: "OTHER", l: "سایر" },
]
const TRAIN_CATS = [
  { v: "COMPARTMENT_2", l: "کوپه ۲ تخته" }, { v: "COMPARTMENT_4", l: "کوپه ۴ تخته" }, { v: "COMPARTMENT_6", l: "کوپه ۶ تخته" },
  { v: "SALON", l: "سالنی" }, { v: "VIP", l: "VIP" }, { v: "SLEEPER_SUITE", l: "سوئیت خواب" }, { v: "OTHER", l: "سایر" },
]
// کد استاندارد هر دسته — خودکار، بدون ورودی آزاد
const CATEGORY_CODE: Record<string, string> = {
  INSIDE: "INS", OCEANVIEW: "OCV", BALCONY: "BAL", SUITE: "SUIT", OTHER: "OTH",
  COMPARTMENT_2: "C2", COMPARTMENT_4: "C4", COMPARTMENT_6: "C6", SALON: "SAL", VIP: "VIP", SLEEPER_SUITE: "SLP",
}

export function CabinTypesEditor({ vehicle, onClose }: { vehicle: VehicleRecord; onClose: () => void }) {
  const isShip = vehicle.kind === "SHIP"
  const cats = isShip ? SHIP_CATS : TRAIN_CATS
  const [rows, setRows] = useState<CabinType[]>([])
  const [err, setErr] = useState("")
  const load = useCallback(async () => { try { setRows(await listCabinTypes(vehicle.id)) } catch (e: any) { setErr(e?.message ?? "خطا") } }, [vehicle.id])
  useEffect(() => { load() }, [load])

  const patch = (i: number, p: Partial<CabinType>) => setRows((l) => l.map((c, j) => (j === i ? { ...c, ...p } : c)))
  const setCategory = (i: number, category: string) => patch(i, { category, code: CATEGORY_CODE[category] ?? "OTH" })
  const addRow = () => {
    const first = cats[0].v
    setRows((l) => [...l, { id: "", vehicleId: vehicle.id, name: "", code: CATEGORY_CODE[first], category: first, maxOccupancy: 4 }])
  }
  const save = async (c: CabinType) => {
    try { if (c.id) await updateCabinType(c.id, c); else await createCabinType(vehicle.id, c); load() } catch (e: any) { setErr(e?.message ?? "خطا") }
  }
  const remove = async (c: CabinType) => {
    if (!c.id) { setRows((l) => l.filter((x) => x !== c)); return }
    try { await deleteCabinType(c.id); load() } catch (e: any) { setErr(e?.message ?? "خطا") }
  }

  return (
    <Panel title={`تایپ‌های ${isShip ? "کابین" : "کوپه"} — ${vehicle.name}`}
      description="کد هر تایپ به‌صورت خودکار و استاندارد از دسته ساخته می‌شود (ورودی آزاد نیست)."
      action={<div className="flex gap-2">
        <Button variant="outline" onClick={onClose}><ArrowLeft className="ml-1 h-4 w-4" />بازگشت</Button>
        <Button onClick={addRow}><Plus className="ml-1 h-4 w-4" />افزودن</Button>
      </div>}>
      {err && <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{err}</div>}
      <div className="space-y-3">
        {rows.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">تایپی تعریف نشده.</p>}
        {rows.map((c, i) => (
          <div key={c.id || i} className="grid items-end gap-3 rounded-lg border border-border p-3 md:grid-cols-[1fr_120px_1fr_90px_auto_auto]">
            <div className="space-y-1.5"><Label className="text-xs">نام *</Label><Input value={c.name} onChange={(e) => patch(i, { name: e.target.value })} placeholder="مثلاً بالکن‌دار" /></div>
            <div className="space-y-1.5"><Label className="text-xs">کد (خودکار)</Label><Input dir="ltr" readOnly value={c.code ?? ""} className="bg-muted/40 text-center font-mono" /></div>
            <div className="space-y-1.5"><Label className="text-xs">دسته</Label>
              <Select value={c.category} onChange={(e) => setCategory(i, e.target.value)}>{cats.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}</Select></div>
            <div className="space-y-1.5"><Label className="text-xs">ظرفیت</Label><Input type="number" min={1} max={12} value={c.maxOccupancy ?? ""} onChange={(e) => patch(i, { maxOccupancy: Number(e.target.value) })} /></div>
            <Button variant="outline" size="icon" onClick={() => save(c)}><Save className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" className="text-destructive" onClick={() => remove(c)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
    </Panel>
  )
}
