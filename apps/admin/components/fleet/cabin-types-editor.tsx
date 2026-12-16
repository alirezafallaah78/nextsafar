/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"
import { useCallback, useEffect, useMemo, useState } from "react"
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
const CATEGORY_CODE: Record<string, string> = {
  INSIDE: "INS", OCEANVIEW: "OCV", BALCONY: "BAL", SUITE: "SUIT", OTHER: "OTH",
  COMPARTMENT_2: "C2", COMPARTMENT_4: "C4", COMPARTMENT_6: "C6", SALON: "SAL", VIP: "VIP", SLEEPER_SUITE: "SLP",
}
const errMsg = (e: any) => {
  const m = e?.response?.data?.message
  return Array.isArray(m) ? m.join("، ") : (typeof m === "string" ? m : e?.message ?? "خطا")
}
const norm = (r: CabinType) => `${r.id}|${r.name}|${r.code ?? ""}|${r.category}|${r.maxOccupancy ?? ""}`

export function CabinTypesEditor({ vehicle, onClose }: { vehicle: VehicleRecord; onClose: () => void }) {
  const isShip = vehicle.kind === "SHIP"
  const cats = isShip ? SHIP_CATS : TRAIN_CATS
  const [rows, setRows] = useState<CabinType[]>([])
  const [original, setOriginal] = useState<CabinType[]>([])
  const [err, setErr] = useState("")
  const [ok, setOk] = useState("")
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try { const d = await listCabinTypes(vehicle.id); setRows(d); setOriginal(d) }
    catch (e: any) { setErr(errMsg(e)) }
  }, [vehicle.id])
  useEffect(() => { load() }, [load])

  const dirty = useMemo(() => rows.length !== original.length || rows.some((r, i) => norm(r) !== norm(original[i])), [rows, original])

  const patch = (i: number, p: Partial<CabinType>) => { setOk(""); setRows((l) => l.map((c, j) => (j === i ? { ...c, ...p } : c))) }
  const setCategory = (i: number, category: string) => patch(i, { category, code: CATEGORY_CODE[category] ?? "OTH" })
  const addRow = () => {
    const used = new Set(rows.map((r) => r.category))
    const first = cats.find((c) => !used.has(c.v))?.v ?? cats[0].v
    setRows((l) => [...l, { id: "", vehicleId: vehicle.id, name: "", code: CATEGORY_CODE[first], category: first, maxOccupancy: 4 }])
  }
  const removeRow = (i: number) => { setOk(""); setRows((l) => l.filter((_, j) => j !== i)) }

  // ذخیرهٔ یکجای همهٔ ردیف‌ها: حذفِ حذف‌شده‌ها، ویرایشِ موجودها، ساختِ جدیدها
  const saveAll = async () => {
    if (saving) return
    setErr(""); setOk("")
    if (rows.some((r) => !r.name.trim())) { setErr("نام همهٔ تایپ‌ها الزامی است"); return }
    setSaving(true)
    try {
      const keep = new Set(rows.filter((r) => r.id).map((r) => r.id))
      for (const o of original) if (!keep.has(o.id)) await deleteCabinType(o.id)
      for (const r of rows) {
        const payload = { ...r, name: r.name.trim(), maxOccupancy: r.maxOccupancy || undefined }
        if (r.id) await updateCabinType(r.id, payload)
        else await createCabinType(vehicle.id, payload)
      }
      const fresh = await listCabinTypes(vehicle.id)
      setRows(fresh); setOriginal(fresh)
      setOk("همهٔ تغییرات ذخیره شد ✓")
    } catch (e: any) {
      setErr(errMsg(e))
      const fresh = await listCabinTypes(vehicle.id).catch(() => null)
      if (fresh) { setRows(fresh); setOriginal(fresh) }
    } finally { setSaving(false) }
  }

  return (
    <Panel title={`تایپ‌های ${isShip ? "کابین" : "کوپه"} — ${vehicle.name}`}
      description="کد هر تایپ خودکار از دسته ساخته می‌شود؛ در صورت تکراری بودن، پسوند می‌گیرد. پس از ویرایش، «ذخیره سازی» را بزنید."
      action={<div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onClose}><ArrowLeft className="ml-1 h-4 w-4" />بازگشت</Button>
        <Button variant="outline" onClick={addRow}><Plus className="ml-1 h-4 w-4" />افزودن</Button>
        <Button onClick={saveAll} disabled={saving || !dirty}><Save className="ml-1 h-4 w-4" />{saving ? "در حال ذخیره..." : "ذخیره سازی"}</Button>
      </div>}>
      {err && <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{err}</div>}
      {ok && !err && <div className="mb-4 rounded-md bg-emerald-500/10 p-3 text-sm text-emerald-600">{ok}</div>}
      {dirty && !err && <div className="mb-4 rounded-md bg-amber-500/10 p-3 text-sm text-amber-600">تغییرات ذخیره‌نشده دارید — «ذخیره سازی» را بزنید.</div>}
      <div className="space-y-3">
        {rows.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">تایپی تعریف نشده.</p>}
        {rows.map((c, i) => (
          <div key={c.id || `new-${i}`} className="grid items-end gap-3 rounded-lg border border-border p-3 md:grid-cols-[1fr_120px_1fr_90px_auto]">
            <div className="space-y-1.5"><Label className="text-xs">نام *</Label><Input value={c.name} onChange={(e) => patch(i, { name: e.target.value })} placeholder="مثلاً بالکن‌دار" /></div>
            <div className="space-y-1.5"><Label className="text-xs">کد (خودکار)</Label><Input dir="ltr" readOnly value={c.code ?? ""} className="bg-muted/40 text-center font-mono" /></div>
            <div className="space-y-1.5"><Label className="text-xs">دسته</Label>
              <Select value={c.category} onChange={(e) => setCategory(i, e.target.value)}>{cats.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}</Select></div>
            <div className="space-y-1.5"><Label className="text-xs">ظرفیت</Label><Input type="number" min={1} max={12} value={c.maxOccupancy ?? ""} onChange={(e) => patch(i, { maxOccupancy: e.target.value === "" ? undefined : Number(e.target.value) })} /></div>
            <Button variant="ghost" size="icon" className="text-destructive" onClick={() => removeRow(i)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
    </Panel>
  )
}
