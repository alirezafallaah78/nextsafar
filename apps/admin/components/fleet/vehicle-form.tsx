/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useState } from "react"
import { Plus, Save, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Panel } from "@/components/dashboard/panel"
import { RichEditor } from "@/components/pages/rich-editor"
import { createFleet, updateFleet, type CabinType, type VehicleKind, type VehicleRecord } from "@/lib/fleet-api"

const SHIP_CATS = [
  { v: "INSIDE", l: "داخلی (Inside)" }, { v: "OCEANVIEW", l: "پنجره‌دار (Ocean View)" },
  { v: "BALCONY", l: "بالکن‌دار (Balcony)" }, { v: "SUITE", l: "سوئیت (Suite)" }, { v: "OTHER", l: "سایر" },
]
const TRAIN_CATS = [
  { v: "COMPARTMENT_2", l: "کوپه ۲ تخته" }, { v: "COMPARTMENT_4", l: "کوپه ۴ تخته" }, { v: "COMPARTMENT_6", l: "کوپه ۶ تخته" },
  { v: "SALON", l: "سالنی" }, { v: "VIP", l: "VIP" }, { v: "SLEEPER_SUITE", l: "سوئیت خواب" }, { v: "OTHER", l: "سایر" },
]
const SHIP_SPECS = [
  { k: "decks", l: "تعداد دک", num: true }, { k: "cabinsCount", l: "تعداد کابین", num: true },
  { k: "tonnage", l: "تناژ (GT)", num: true }, { k: "yearBuilt", l: "سال ساخت", num: true },
  { k: "lengthM", l: "طول (متر)", num: true }, { k: "speedKnots", l: "سرعت (گره)", num: true },
]
const TRAIN_SPECS = [
  { k: "coachCount", l: "تعداد واگن", num: true }, { k: "maxSpeedKmh", l: "حداکثر سرعت (km/h)", num: true },
  { k: "route", l: "مسیر (مثلاً تهران–استانبول)", num: false }, { k: "gauge", l: "عرض خط", num: false },
  { k: "builtYear", l: "سال ساخت", num: true },
]

interface Props { kind: VehicleKind; initial: VehicleRecord | null; onSaved: () => void; onCancel: () => void }

export function VehicleForm({ kind, initial, onSaved, onCancel }: Props) {
  const isShip = kind === "SHIP"
  const cats = isShip ? SHIP_CATS : TRAIN_CATS
  const specsCfg = isShip ? SHIP_SPECS : TRAIN_SPECS
  const [f, setF] = useState({
    name: initial?.name ?? "", nameEn: initial?.nameEn ?? "", slug: initial?.slug ?? "",
    operator: initial?.operator ?? "", stars: initial?.stars ?? 0, capacity: initial?.capacity ?? 0,
    featuredImage: initial?.featuredImage ?? "", shortDescription: initial?.shortDescription ?? "",
    fullDescription: initial?.fullDescription ?? "", isActive: initial?.isActive ?? true, sortOrder: initial?.sortOrder ?? 0,
    seoTitle: initial?.seoTitle ?? "", seoDescription: initial?.seoDescription ?? "", seoImage: initial?.seoImage ?? "",
    focusKeyword: initial?.focusKeyword ?? "", ogImage: initial?.ogImage ?? "", canonical: initial?.canonical ?? "",
  })
  const [gallery, setGallery] = useState<string[]>(initial?.galleryImages ?? [])
  const [amenitiesText, setAmenitiesText] = useState((initial?.amenities ?? []).join("، "))
  const [specs, setSpecs] = useState<Record<string, any>>(initial?.specs ?? {})
  const [cabins, setCabins] = useState<CabinType[]>(initial?.cabinTypes ?? [])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")

  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }))
  const patchCabin = (i: number, p: Partial<CabinType>) => setCabins((l) => l.map((c, j) => (j === i ? { ...c, ...p } : c)))

  const save = async () => {
    setErr("")
    if (!f.name.trim()) { setErr("نام الزامی است"); return }
    setBusy(true)
    try {
      const cleanSpecs: Record<string, any> = {}
      for (const s of specsCfg) { const v = specs[s.k]; if (v !== "" && v != null) cleanSpecs[s.k] = s.num ? Number(v) : v }
      const payload: any = {
        kind, name: f.name.trim(), nameEn: f.nameEn || undefined, slug: f.slug || undefined,
        operator: f.operator || undefined, stars: f.stars || undefined, capacity: f.capacity || undefined,
        featuredImage: f.featuredImage || undefined, galleryImages: gallery.filter(Boolean),
        shortDescription: f.shortDescription || undefined, fullDescription: f.fullDescription || undefined,
        amenities: amenitiesText.split(/[,،]/).map((x) => x.trim()).filter(Boolean),
        specs: cleanSpecs, isActive: f.isActive, sortOrder: f.sortOrder,
        seoTitle: f.seoTitle || undefined, seoDescription: f.seoDescription || undefined, seoImage: f.seoImage || undefined,
        focusKeyword: f.focusKeyword || undefined, ogImage: f.ogImage || undefined, canonical: f.canonical || undefined,
        cabinTypes: cabins.filter((c) => c.name.trim()).map((c, i) => ({ ...c, sortOrder: i + 1 })),
      }
      if (initial) await updateFleet(initial.id, payload); else await createFleet(payload)
      onSaved()
    } catch (e: any) { setErr(e?.message ?? "خطا در ذخیره") } finally { setBusy(false) }
  }

  return (
    <div className="space-y-6">
      <Panel title={initial ? `ویرایش ${isShip ? "کشتی" : "قطار"}` : `${isShip ? "کشتی" : "قطار"} جدید`}
        action={<div className="flex gap-2">
          <Button variant="outline" onClick={onCancel}><X className="ml-1 h-4 w-4" />انصراف</Button>
          <Button onClick={save} disabled={busy}><Save className="ml-1 h-4 w-4" />{busy ? "در حال ذخیره..." : "ذخیره"}</Button>
        </div>}>
        {err && <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{err}</div>}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5"><Label>نام *</Label><Input value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder={isShip ? "مثلاً سلستیل کریستال" : "مثلاً قطار فدک"} /></div>
          <div className="space-y-1.5"><Label>نام انگلیسی</Label><Input dir="ltr" value={f.nameEn} onChange={(e) => set({ nameEn: e.target.value })} placeholder="Celestyal Crystal" /></div>
          <div className="space-y-1.5"><Label>اسلاگ (خودکار از نام انگلیسی)</Label><Input dir="ltr" value={f.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="celestyal-crystal" /></div>
          <div className="space-y-1.5"><Label>{isShip ? "خط کروز" : "شرکت ریلی"}</Label><Input value={f.operator} onChange={(e) => set({ operator: e.target.value })} placeholder={isShip ? "Celestyal / MSC" : "رجا / فدک"} /></div>
          <div className="space-y-1.5"><Label>ستاره</Label>
            <Select value={String(f.stars)} onChange={(e) => set({ stars: Number(e.target.value) })}>
              <option value="0">—</option>{[1,2,3,4,5].map((n) => <option key={n} value={n}>{n} ستاره</option>)}
            </Select></div>
          <div className="space-y-1.5"><Label>ظرفیت (نفر)</Label><Input type="number" min={0} value={f.capacity} onChange={(e) => set({ capacity: Number(e.target.value) })} /></div>
          <div className="space-y-1.5"><Label>وضعیت</Label>
            <Select value={f.isActive ? "1" : "0"} onChange={(e) => set({ isActive: e.target.value === "1" })}>
              <option value="1">فعال</option><option value="0">غیرفعال</option>
            </Select></div>
          <div className="space-y-1.5"><Label>ترتیب نمایش</Label><Input type="number" value={f.sortOrder} onChange={(e) => set({ sortOrder: Number(e.target.value) })} /></div>
        </div>
      </Panel>

      <Panel title="تصاویر" description="تصویر شاخص + گالری (آدرس URL تصاویر)">
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>تصویر شاخص (URL)</Label>
            <div className="flex gap-3"><Input dir="ltr" value={f.featuredImage} onChange={(e) => set({ featuredImage: e.target.value })} placeholder="https://..." />
              {f.featuredImage && <img src={f.featuredImage} alt="" className="h-10 w-16 rounded object-cover" />}</div></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between"><Label>گالری</Label>
              <Button size="sm" variant="outline" onClick={() => setGallery((g) => [...g, ""])}><Plus className="ml-1 h-3.5 w-3.5" />افزودن تصویر</Button></div>
            {gallery.map((g, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input dir="ltr" value={g} onChange={(e) => setGallery((l) => l.map((x, j) => (j === i ? e.target.value : x)))} placeholder="https://..." />
                {g && <img src={g} alt="" className="h-9 w-14 rounded object-cover" />}
                <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setGallery((l) => l.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <Panel title={`درباره ${isShip ? "کشتی" : "قطار"}`}>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label>توضیح کوتاه</Label><Textarea rows={2} value={f.shortDescription} onChange={(e) => set({ shortDescription: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>متن کامل (برای صفحه اختصاصی و سئو)</Label>
            <RichEditor value={f.fullDescription} onChange={(html) => set({ fullDescription: html })} minHeight={220} /></div>
        </div>
      </Panel>

      <Panel title="امکانات" description="با ویرگول جدا کنید">
        <Input value={amenitiesText} onChange={(e) => setAmenitiesText(e.target.value)} placeholder="رستوران، استخر، اسپا، وای‌فای" />
      </Panel>

      <Panel title="مشخصات فنی">
        <div className="grid gap-4 md:grid-cols-3">
          {specsCfg.map((s) => (
            <div key={s.k} className="space-y-1.5"><Label>{s.l}</Label>
              <Input type={s.num ? "number" : "text"} value={specs[s.k] ?? ""} onChange={(e) => setSpecs((x) => ({ ...x, [s.k]: e.target.value }))} /></div>
          ))}
        </div>
      </Panel>

      <Panel title={isShip ? "تایپ‌های کابین" : "تایپ‌های کوپه"} description="این تایپ‌ها هنگام انتخاب وسیله در تور، خودکار لود می‌شوند"
        action={<Button size="sm" variant="outline" onClick={() => setCabins((l) => [...l, { name: "", code: "", category: cats[0].v, maxOccupancy: 4 }])}><Plus className="ml-1 h-3.5 w-3.5" />افزودن</Button>}>
        <div className="space-y-3">
          {cabins.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">تایپی تعریف نشده.</p>}
          {cabins.map((c, i) => (
            <div key={i} className="grid items-end gap-3 rounded-lg border border-border p-3 md:grid-cols-[1fr_100px_1fr_100px_auto]">
              <div className="space-y-1.5"><Label className="text-xs">نام *</Label><Input value={c.name} onChange={(e) => patchCabin(i, { name: e.target.value })} /></div>
              <div className="space-y-1.5"><Label className="text-xs">کد</Label><Input dir="ltr" value={c.code ?? ""} onChange={(e) => patchCabin(i, { code: e.target.value })} /></div>
              <div className="space-y-1.5"><Label className="text-xs">دسته</Label>
                <Select value={c.category} onChange={(e) => patchCabin(i, { category: e.target.value })}>{cats.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}</Select></div>
              <div className="space-y-1.5"><Label className="text-xs">ظرفیت</Label><Input type="number" min={1} max={12} value={c.maxOccupancy ?? ""} onChange={(e) => patchCabin(i, { maxOccupancy: Number(e.target.value) })} /></div>
              <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setCabins((l) => l.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="سئو" description="برای صفحه اختصاصی این وسیله در سایت">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5"><Label>عنوان سئو ({f.seoTitle.length}/60)</Label><Input value={f.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>کلمه کلیدی</Label><Input value={f.focusKeyword} onChange={(e) => set({ focusKeyword: e.target.value })} /></div>
          <div className="space-y-1.5 md:col-span-2"><Label>توضیح متا ({f.seoDescription.length}/160)</Label><Textarea rows={2} value={f.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>تصویر سئو (URL)</Label><Input dir="ltr" value={f.seoImage} onChange={(e) => set({ seoImage: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>تصویر OG (URL)</Label><Input dir="ltr" value={f.ogImage} onChange={(e) => set({ ogImage: e.target.value })} /></div>
          <div className="space-y-1.5 md:col-span-2"><Label>Canonical (URL)</Label><Input dir="ltr" value={f.canonical} onChange={(e) => set({ canonical: e.target.value })} /></div>
        </div>
      </Panel>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>انصراف</Button>
        <Button onClick={save} disabled={busy}><Save className="ml-1 h-4 w-4" />{busy ? "در حال ذخیره..." : "ذخیره"}</Button>
      </div>
    </div>
  )
}
