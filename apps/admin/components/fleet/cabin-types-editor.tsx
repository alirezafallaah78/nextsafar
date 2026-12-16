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

const SHIP_CATS = [{v:"INSIDE",l:"داخلی"},{v:"OCEANVIEW",l:"پنجره‌دار"},{v:"BALCONY",l:"بالکن‌دار"},{v:"SUITE",l:"سوئیت"},{v:"OTHER",l:"سایر"}]
const TRAIN_CATS = [{v:"COMPARTMENT_2",l:"کوپه ۲ تخته"},{v:"COMPARTMENT_4",l:"کوپه ۴ تخته"},{v:"COMPARTMENT_6",l:"کوپه ۶ تخته"},{v:"SALON",l:"سالنی"},{v:"VIP",l:"VIP"},{v:"SLEEPER_SUITE",l:"سوئیت خواب"},{v:"OTHER",l:"سایر"}]

export function CabinTypesEditor({ vehicle, onClose }: { vehicle: VehicleRecord; onClose: () => void }) {
  const cats = vehicle.kind === "SHIP" ? SHIP_CATS : TRAIN_CATS
  const [rows, setRows] = useState<CabinType[]>([])
  const [err, setErr] = useState("")
  const load = useCallback(async () => { try { setRows(await listCabinTypes(vehicle.id)) } catch (e: any) { setErr(e?.message ?? "خطا") } }, [vehicle.id])
  useEffect(() => { load() }, [load])
  const patch = (i: number, p: Partial<CabinType>) => setRows((l) => l.map((c, j) => (j === i ? { ...c, ...p } : c)))
  const save = async (c: CabinType) => { try { if (c.id) await updateCabinType(c.id, c); else await createCabinType(vehicle.id, c); load() } catch (e: any) { setErr(e?.message ?? "خطا") } }
  const remove = async (c: CabinType) => { if (!c.id) { setRows((l) => l.filter((x) => x !== c)); return } try { await deleteCabinType(c.id); load() } catch (e: any) { setErr(e?.message ?? "خطا") } }

  return (
    <Panel title={`تایپ‌های ${vehicle.kind === "SHIP" ? "کابین" : "کوپه"} — ${vehicle.name}`}
      description="این تایپ‌ها هنگام انتخاب وسیله در تور، خودکار لود می‌شوند. محتوای وسیله را در وردپرس ویرایش کنید."
      action={<div className="flex gap-2">
        <Button variant="outline" onClick={onClose}><ArrowLeft className="ml-1 h-4 w-4" />بازگشت</Button>
        <Button onClick={() => setRows((l) => [...l, { id: "", vehicleId: vehicle.id, name: "", code: "", category: cats[0].v, maxOccupancy: 4 }])}><Plus className="ml-1 h-4 w-4" />افزودن</Button>
      </div>}>
      {err && <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{err}</div>}
      <div className="space-y-3">
        {rows.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">تایپی تعریف نشده.</p>}
        {rows.map((c, i) => (
          <div key={c.id || i} className="grid items-end gap-3 rounded-lg border border-border p-3 md:grid-cols-[1fr_100px_1fr_100px_auto_auto]">
            <div className="space-y-1.5"><Label className="text-xs">نام *</Label><Input value={c.name} onChange={(e) => patch(i, { name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label className="text-xs">کد</Label><Input dir="ltr" value={c.code ?? ""} onChange={(e) => patch(i, { code: e.target.value })} /></div>
            <div className="space-y-1.5"><Label className="text-xs">دسته</Label>
              <Select value={c.category} onChange={(e) => patch(i, { category: e.target.value })}>{cats.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}</Select></div>
            <div className="space-y-1.5"><Label className="text-xs">ظرفیت</Label><Input type="number" min={1} max={12} value={c.maxOccupancy ?? ""} onChange={(e) => patch(i, { maxOccupancy: Number(e.target.value) })} /></div>
            <Button variant="outline" size="icon" onClick={() => save(c)}><Save className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" className="text-destructive" onClick={() => remove(c)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
    </Panel>
  )
}
