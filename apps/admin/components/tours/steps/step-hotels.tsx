"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowDown, ArrowUp, BedDouble, Car, GripVertical, MapPin, Plane, Plus, Ship, Star, Train, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { MoneyInput } from "@/components/ui/money-input"
import { Panel } from "@/components/dashboard/panel"
import { faNum } from "@/lib/jalali"
import { listDestinations, type TourDestination } from "@/lib/tour-taxonomies"
import { currencyLabels, getVehicle, type TourCurrency, type Vehicle, type VehicleDetail } from "@/lib/tours-api"
import type { AdminHotelRecord } from "@/lib/admin-hotels"
import { HotelPicker } from "../hotel-picker"
import { VehiclePicker } from "../vehicle-picker"
import {
  PLACE_NIGHTS, RATE_TYPES, activeCurrencies, currencyLabel, emptyRates, ensureCombined,
  nightsTotal, uid, type FormCabin, type FormHotel, type FormPackage, type FormSegment, type TourFormV2,
} from "@/lib/tour-form"

const AIRLINES = [
  "ماهان","ایران‌ایر (هما)","آسمان","تابان","کیش‌ایر","قشم‌ایر","زاگرس","پویا","معراج","ساها",
  "ترکیش (Turkish)","قطر (Qatar)","امارات (Emirates)","فلای‌دوبی (flydubai)","ایرعربیا (Air Arabia)",
  "لوفت‌هانزا (Lufthansa)","آئروفلوت (Aeroflot)","چین جنوبی (China Southern)","مالزی (Malaysia)","تایلند (Thai)","سایر",
]

interface Props { data: TourFormV2; onChange: (f: TourFormV2) => void }

export function StepHotels({ data, onChange }: Props) {
  useEffect(() => {
    if (data.tourKind === "COMBINED") {
      const n = ensureCombined(data)
      if (n.places.length !== data.places.length || n.packages.some((p, i) => p.slots.length !== data.packages[i]?.slots.length)) onChange(n)
    }
  }, [data.tourKind, data.placeCount]) // eslint-disable-line react-hooks/exhaustive-deps

  if (data.tourKind === "COMBINED") return <CombinedHotels data={ensureCombined(data)} onChange={onChange} />
  if (data.tourKind === "CRUISE" || data.tourKind === "TRAIN") return <VehicleHotels data={data} onChange={onChange} />
  return <SingleHotels data={data} onChange={onChange} />
}

/* ═══════════ تور تکی ═══════════ */
function SingleHotels({ data, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [sort, setSort] = useState("manual")
  const curs = activeCurrencies(data)
  const hotels = data.hotels
  const set = (l: FormHotel[]) => onChange({ ...data, hotels: l })

  const add = (h: AdminHotelRecord) => {
    if (hotels.some((x) => x.hotelId === h.id)) return
    const prices: Partial<Record<TourCurrency, ReturnType<typeof emptyRates>>> = {}
    for (const c of curs) prices[c] = emptyRates()
    set([...hotels, { key: uid(), hotelId: h.id, name: h.name, city: h.city, country: h.country, stars: h.stars, image: h.featuredImage, nights: 0, prices }])
  }
  const patchRate = (key: string, cur: TourCurrency, field: string, v: number) =>
    set(hotels.map((h) => h.key === key ? { ...h, prices: { ...h.prices, [cur]: { ...(h.prices[cur] ?? emptyRates()), [field]: v } } } : h))
  const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= hotels.length) return; const l = [...hotels]; [l[i], l[j]] = [l[j], l[i]]; set(l) }
  const onDrop = (i: number) => { if (dragIdx === null || dragIdx === i) return; const l = [...hotels]; const [m] = l.splice(dragIdx, 1); l.splice(i, 0, m); set(l); setDragIdx(null) }
  const applySort = (v: string) => { setSort(v); if (v === "manual") return; const d = v === "asc" ? 1 : -1
    set([...hotels].sort((a, b) => d * ((a.prices[data.primaryCurrency]?.doublePrice ?? 0) - (b.prices[data.primaryCurrency]?.doublePrice ?? 0)))) }

  useEffect(() => {
    let ch = false
    const next = hotels.map((h) => { const p = { ...h.prices }; for (const c of curs) if (!p[c]) { p[c] = emptyRates(); ch = true } return { ...h, prices: p } })
    if (ch) set(next)
  }, [data.primaryCurrency, data.secondaryCurrency]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Panel title="هتل‌ها و نرخ‌ها" description="گزینه‌های هتل این تور — کمترین نرخ، قیمت «شروع از» می‌شود"
      action={
        <div className="flex items-center gap-2">
          <Select value={sort} onChange={(e) => applySort(e.target.value)} className="w-44">
            <option value="manual">مرتب‌سازی دستی</option><option value="asc">ارزان‌ترین (دبل)</option><option value="desc">گران‌ترین (دبل)</option>
          </Select>
          <Button onClick={() => setOpen((v) => !v)} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark"><Plus className="ml-2 h-4 w-4" />افزودن هتل</Button>
        </div>
      }>
      <HotelPicker open={open} onClose={() => setOpen(false)} onPick={add} excludeIds={hotels.map((h) => h.hotelId)} multi />
      {hotels.length === 0 ? (
        <div className="py-12 text-center"><BedDouble className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" /><p className="text-sm text-muted-foreground">هنوز هتلی اضافه نشده.</p></div>
      ) : (
        <div className="space-y-4">
          {hotels.map((h, i) => (
            <div key={h.key} draggable onDragStart={() => setDragIdx(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => onDrop(i)}
              className={`rounded-lg border border-border bg-card p-4 ${dragIdx === i ? "opacity-50" : ""}`}>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground" />
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">{faNum(i + 1)}</span>
                  {h.image && <img src={h.image} alt="" className="h-8 w-11 rounded object-cover" />}
                  <div className="min-w-0"><p className="truncate text-sm font-bold text-foreground">{h.name}</p>
                    <p className="text-xs text-muted-foreground">{[h.city, h.country].filter(Boolean).join("، ")}</p></div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === hotels.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => set(hotels.filter((x) => x.key !== h.key))}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
              <RateRows curs={curs} prices={h.prices} onRate={(cur, f, v) => patchRate(h.key, cur, f, v)} />
            </div>
          ))}
        </div>
      )}
    </Panel>
  )
}

/* ═══════════ تور ترکیبی ═══════════ */
function CombinedHotels({ data, onChange }: Props) {
  const [dests, setDests] = useState<TourDestination[]>([])
  const [pick, setPick] = useState<{ pkgKey: string; idx: number } | null>(null)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [sort, setSort] = useState("manual")
  const curs = activeCurrencies(data)

  useEffect(() => { listDestinations().then(setDests).catch(() => setDests([])) }, [])
  const countries = useMemo(() => dests.filter((d) => d.kind === "COUNTRY" && !d.parentId), [dests])
  const citiesOf = (id: string) => dests.filter((d) => d.parentId === id)
  const placeLabel = (i: number) => {
    const p = data.places[i]; if (!p) return `مکان ${i + 1}`
    const c = dests.find((d) => d.id === p.cityId); const co = dests.find((d) => d.id === p.countryId)
    return c?.name ?? co?.name ?? `مکان ${i + 1}`
  }
  const setPlaces = (l: typeof data.places) => onChange({ ...data, places: l })
  const setPkgs = (l: FormPackage[]) => onChange({ ...data, packages: l })
  const patchPlace = (key: string, p: any) => setPlaces(data.places.map((x) => x.key === key ? { ...x, ...p } : x))
  const patchPkg = (key: string, p: any) => setPkgs(data.packages.map((x) => x.key === key ? { ...x, ...p } : x))
  const addPkg = () => {
    const prices: any = {}; for (const c of curs) prices[c] = emptyRates()
    setPkgs([...data.packages, { key: uid(), label: "", slots: Array(data.placeCount).fill(null), prices }])
  }
  const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= data.packages.length) return; const l = [...data.packages]; [l[i], l[j]] = [l[j], l[i]]; setPkgs(l) }
  const onDrop = (i: number) => { if (dragIdx === null || dragIdx === i) return; const l = [...data.packages]; const [m] = l.splice(dragIdx, 1); l.splice(i, 0, m); setPkgs(l); setDragIdx(null) }
  const applySort = (v: string) => { setSort(v); if (v === "manual") return; const d = v === "asc" ? 1 : -1
    setPkgs([...data.packages].sort((a, b) => d * ((a.prices[data.primaryCurrency]?.doublePrice ?? 0) - (b.prices[data.primaryCurrency]?.doublePrice ?? 0)))) }

  return (
    <div className="space-y-6">
      <Panel title="مکان‌های تور" description={`برای هر مکان کشور/شهر و تعداد شب را مشخص کنید — مجموع: ${faNum(nightsTotal(data))} شب`}>
        <div className="space-y-3">
          {data.places.map((p, i) => (
            <div key={p.key} className="grid items-end gap-3 rounded-lg border border-border bg-card p-3 md:grid-cols-[auto_1fr_1fr_140px]">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-sm font-bold text-primary">{faNum(i + 1)}</span>
              <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">کشور *</Label>
                <Select value={p.countryId} onChange={(e) => patchPlace(p.key, { countryId: e.target.value, cityId: "" })}>
                  <option value="">انتخاب کشور...</option>{countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select></div>
              <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">شهر (اختیاری)</Label>
                <Select value={p.cityId} onChange={(e) => patchPlace(p.key, { cityId: e.target.value })} disabled={!p.countryId}>
                  <option value="">— کل کشور —</option>{citiesOf(p.countryId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select></div>
              <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">شب (۱ تا ۱۴)</Label>
                <Select value={String(p.nights)} onChange={(e) => patchPlace(p.key, { nights: Number(e.target.value) })}>
                  {PLACE_NIGHTS.map((n) => <option key={n} value={n}>{faNum(n)} شب</option>)}
                </Select></div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="ردیف‌های ترکیب هتل" description={`هر ردیف = ${faNum(data.placeCount)} هتل (یکی برای هر مکان) با یک نرخ واحد`}
        action={
          <div className="flex items-center gap-2">
            <Select value={sort} onChange={(e) => applySort(e.target.value)} className="w-44">
              <option value="manual">مرتب‌سازی دستی</option><option value="asc">ارزان‌ترین (دبل)</option><option value="desc">گران‌ترین (دبل)</option>
            </Select>
            <Button onClick={addPkg} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark"><Plus className="ml-2 h-4 w-4" />افزودن ردیف</Button>
          </div>
        }>
        <HotelPicker open={!!pick} onClose={() => setPick(null)}
          title={pick ? `ردیف ${data.packages.findIndex((p) => p.key === pick.pkgKey) + 1} — ${placeLabel(pick.idx)}` : undefined}
          onPick={(h) => {
            if (!pick) return
            const pk = data.packages.find((p) => p.key === pick.pkgKey); if (!pk) return
            const slots = [...pk.slots]
            slots[pick.idx] = { hotelId: h.id, name: h.name, city: h.city, country: h.country, stars: h.stars, image: h.featuredImage }
            patchPkg(pk.key, { slots }); setPick(null)
          }} />

        {data.packages.length === 0 ? (
          <div className="py-12 text-center"><BedDouble className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" /><p className="text-sm text-muted-foreground">هنوز ردیفی ساخته نشده — «افزودن ردیف» را بزنید.</p></div>
        ) : (
          <div className="space-y-4">
            {data.packages.map((pk, i) => (
              <div key={pk.key} draggable onDragStart={() => setDragIdx(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => onDrop(i)}
                className={`rounded-lg border border-border bg-card p-4 ${dragIdx === i ? "opacity-50" : ""}`}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground" />
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">{faNum(i + 1)}</span>
                    <Input value={pk.label} onChange={(e) => patchPkg(pk.key, { label: e.target.value })} placeholder={`ردیف ${i + 1} (عنوان اختیاری)`} className="h-8 w-56" />
                    {pk.slots.every(Boolean) ? <Badge variant="success">کامل</Badge> : <Badge variant="warning">ناقص</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === data.packages.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => setPkgs(data.packages.filter((x) => x.key !== pk.key))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>

                <div className="mb-3 grid gap-3 md:grid-cols-3">
                  {pk.slots.map((s, j) => (
                    <div key={j} className={`rounded-md border p-3 ${s ? "border-border bg-muted/30" : "border-dashed border-primary/40 bg-primary/5"}`}>
                      <p className="mb-2 flex items-center gap-1 text-[11px] font-bold text-primary"><MapPin className="h-3 w-3" />{placeLabel(j)}</p>
                      {s ? (
                        <div className="flex items-center gap-2">
                          {s.image ? <img src={s.image} alt="" className="h-9 w-12 rounded object-cover" /> : <div className="flex h-9 w-12 items-center justify-center rounded bg-muted"><BedDouble className="h-4 w-4 text-muted-foreground" /></div>}
                          <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-foreground">{s.name}</p>
                            {!!s.stars && <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground"><Star className="h-2.5 w-2.5 fill-primary text-primary" />{faNum(s.stars)}</span>}</div>
                          <Button variant="ghost" size="sm" onClick={() => setPick({ pkgKey: pk.key, idx: j })}>تغییر</Button>
                        </div>
                      ) : (
                        <Button size="sm" variant="outline" className="w-full rounded-sm" onClick={() => setPick({ pkgKey: pk.key, idx: j })}><Plus className="ml-1.5 h-3.5 w-3.5" />انتخاب هتل</Button>
                      )}
                    </div>
                  ))}
                </div>

                <RateRows curs={curs} prices={pk.prices} onRate={(cur, f, v) => patchPkg(pk.key, { prices: { ...pk.prices, [cur]: { ...(pk.prices[cur] ?? emptyRates()), [f]: v } } })} />
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}

/* ═══════════ تور کروز / قطار ═══════════ */
function VehicleHotels({ data, onChange }: Props) {
  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false)
  const [vehicleDetail, setVehicleDetail] = useState<VehicleDetail | null>(null)
  const [segHotelPick, setSegHotelPick] = useState<string | null>(null)
  const curs = activeCurrencies(data)
  const vehicleKind: "SHIP" | "TRAIN" = data.tourKind === "CRUISE" ? "SHIP" : "TRAIN"
  const allowed: ("HOTEL" | "FLIGHT" | "TRAIN")[] = data.tourKind === "CRUISE" ? ["HOTEL", "FLIGHT"] : ["HOTEL", "TRAIN"]

  useEffect(() => {
    if (data.vehicleId && (!vehicleDetail || vehicleDetail.id !== data.vehicleId)) {
      getVehicle(data.vehicleId).then(setVehicleDetail).catch(() => setVehicleDetail(null))
    }
  }, [data.vehicleId]) // eslint-disable-line react-hooks/exhaustive-deps

  const onPickVehicle = (v: Vehicle) => {
    onChange({ ...data, vehicleId: v.id, vehicle: v, vehicleNights: data.vehicleNights ?? 1 })
    getVehicle(v.id).then((detail) => {
      setVehicleDetail(detail)
      const cabins = detail.cabinTypes.map((ct, i) => ({
        key: "cabin-" + (i + 1), name: ct.name, code: ct.code ?? null, vehicleCabinTypeId: ct.id, priority: i + 1,
        prices: Object.fromEntries(curs.map((c) => [c, emptyRates()])),
      }))
      onChange({ ...data, vehicleId: v.id, vehicle: v, vehicleNights: data.vehicleNights ?? 1, cabins })
    })
  }

  const addCabin = () => {
    const prices: Partial<Record<TourCurrency, ReturnType<typeof emptyRates>>> = {}
    for (const c of curs) prices[c] = emptyRates()
    onChange({ ...data, cabins: [...data.cabins, { key: uid(), name: "", code: null, priority: data.cabins.length + 1, prices }] })
  }
  const patchCabin = (key: string, pa: any) => onChange({ ...data, cabins: data.cabins.map((c) => c.key === key ? { ...c, ...pa } : c) })

  const addSegment = (kind: "HOTEL" | "FLIGHT" | "TRAIN") => {
    const seg: FormSegment = {
      key: uid(), kind, priority: data.segments.length + 1, label: null,
      destinationId: null, destinationText: null, hotelId: null, hotel: null,
      nights: kind === "HOTEL" ? 1 : 0, originText: null, roundTrip: true, airline: "",
      prices: { [data.primaryCurrency]: emptyRates() },
    }
    onChange({ ...data, segments: [...data.segments, seg] })
  }
  const patchSegment = (key: string, pa: any) => onChange({ ...data, segments: data.segments.map((x) => x.key === key ? { ...x, ...pa } : x) })
  const segCur = (x: FormSegment): TourCurrency => (Object.keys(x.prices ?? {})[0] as TourCurrency) ?? data.primaryCurrency
  const segAmt = (x: FormSegment): number => x.prices?.[segCur(x)]?.doublePrice ?? 0
  const setSegPrice = (key: string, cur: TourCurrency, amt: number) => {
    const r = { doublePrice: amt, singlePrice: amt, extraBedPrice: amt, childNoBedPrice: amt, infantPrice: amt }
    patchSegment(key, { prices: { [cur]: r } })
  }

  return (
    <div className="space-y-6">
      <Panel title="انتخاب وسیله نقلیه" description={data.tourKind === "CRUISE" ? "کشتی کروز را انتخاب کنید" : "قطار را انتخاب کنید"}>
        <VehiclePicker open={vehiclePickerOpen} onClose={() => setVehiclePickerOpen(false)} onPick={onPickVehicle} excludeId={data.vehicleId} kind={vehicleKind} />
        {data.vehicle ? (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
            {data.vehicle.featuredImage ? <img src={data.vehicle.featuredImage} alt="" className="h-16 w-24 rounded object-cover" /> : <Ship className="h-16 w-24 text-muted-foreground" />}
            <div className="flex-1">
              <p className="font-bold">{data.vehicle.name}</p>
              <p className="text-sm text-muted-foreground">{data.vehicle.operator ?? ""}</p>
            </div>
            <Button variant="outline" onClick={() => setVehiclePickerOpen(true)}>تغییر</Button>
          </div>
        ) : (
          <Button onClick={() => setVehiclePickerOpen(true)}><Plus className="ml-2 h-4 w-4" />انتخاب {data.tourKind === "CRUISE" ? "کشتی" : "قطار"}</Button>
        )}
        {data.vehicle && (
          <div className="mt-3 space-y-1.5">
            <Label>تعداد شب {data.tourKind === "CRUISE" ? "کروز" : "قطار"} *</Label>
            <Input type="number" min={1} max={60} value={data.vehicleNights ?? 1} onChange={(e) => onChange({ ...data, vehicleNights: Number(e.target.value) })} className="w-32" />
          </div>
        )}
      </Panel>

      {data.vehicle && (
        <Panel title="انواع اتاق/کوپه" description="تایپ‌های کابین از کاتالوگ لود شده‌اند — نرخ‌های ۵گانه per ارز را وارد کنید"
          action={<Button onClick={addCabin}><Plus className="ml-2 h-4 w-4" />افزودن دستی</Button>}>
          {data.cabins.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">کابینی تعریف نشده — ابتدا وسیله را انتخاب کنید یا «افزودن دستی» را بزنید.</p>
          ) : (
            <div className="space-y-4">
              {data.cabins.map((c, i) => (
                <div key={c.key} className="rounded-lg border border-border bg-card p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
                    <Input value={c.name} onChange={(e) => patchCabin(c.key, { name: e.target.value })} placeholder="نام کابین" className="h-8 flex-1" />
                    {c.code && <Badge variant="secondary">{c.code}</Badge>}
                    <Button variant="ghost" size="icon" onClick={() => onChange({ ...data, cabins: data.cabins.filter((x) => x.key !== c.key) })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                  <RateRows curs={curs} prices={c.prices} onRate={(cur, f, v) => patchCabin(c.key, { prices: { ...c.prices, [cur]: { ...(c.prices[cur] ?? emptyRates()), [f]: v } } })} />
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      <Panel title="بخش‌های افزودنی" description={data.tourKind === "CRUISE" ? "هتل قبل/بعد کروز و پرواز رفت/برگشت را اضافه کنید" : "هتل و قطار را اضافه کنید"}
        action={
          <div className="flex flex-wrap gap-2">
            {allowed.includes("HOTEL") && <Button variant="outline" onClick={() => addSegment("HOTEL")}><BedDouble className="ml-2 h-4 w-4" />هتل</Button>}
            {allowed.includes("FLIGHT") && <Button variant="outline" onClick={() => addSegment("FLIGHT")}><Plane className="ml-2 h-4 w-4" />پرواز</Button>}
            {allowed.includes("TRAIN") && <Button variant="outline" onClick={() => addSegment("TRAIN")}><Train className="ml-2 h-4 w-4" />قطار</Button>}
          </div>
        }>
        <HotelPicker open={!!segHotelPick} onClose={() => setSegHotelPick(null)} title="انتخاب هتل برای بخش"
          onPick={(h) => {
            if (!segHotelPick) return
            const seg = data.segments.find((x) => x.key === segHotelPick)
            if (seg) patchSegment(seg.key, { hotelId: h.id, hotel: { id: h.id, name: h.name, city: h.city, country: h.country, stars: h.stars, featuredImage: h.featuredImage } })
            setSegHotelPick(null)
          }} />
        {data.segments.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">بخشی تعریف نشده — از دکمه‌های بالا اضافه کنید.</p>
        ) : (
          <div className="space-y-4">
            {data.segments.map((s, i) => (
              <div key={s.key} className="rounded-lg border border-border bg-card p-4">
                <div className="mb-3 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
                  <Badge variant={s.kind === "HOTEL" ? "success" : s.kind === "FLIGHT" ? "info" : "warning"}>{s.kind === "HOTEL" ? "هتل" : s.kind === "FLIGHT" ? "پرواز" : "قطار"}</Badge>
                  <Button variant="ghost" size="icon" className="ms-auto" onClick={() => onChange({ ...data, segments: data.segments.filter((x) => x.key !== s.key) })}><Trash2 className="h-4 w-4" /></Button>
                </div>

                {s.kind === "HOTEL" ? (
                  <div className="space-y-3">
                    {s.hotel ? (
                      <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 p-2">
                        {s.hotel.featuredImage ? <img src={s.hotel.featuredImage} alt="" className="h-10 w-14 rounded object-cover" /> : <BedDouble className="h-10 w-14 text-muted-foreground" />}
                        <div className="flex-1"><p className="text-sm font-bold">{s.hotel.name}</p><p className="text-xs text-muted-foreground">{[s.hotel.city, s.hotel.country].filter(Boolean).join("، ")}</p></div>
                        <Button variant="ghost" size="sm" onClick={() => setSegHotelPick(s.key)}>تغییر</Button>
                      </div>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => setSegHotelPick(s.key)}><Plus className="ml-1.5 h-3.5 w-3.5" />انتخاب هتل</Button>
                    )}
                    <div className="space-y-1.5"><Label>تعداد شب</Label>
                      <Input type="number" min={1} max={30} value={s.nights} onChange={(e) => patchSegment(s.key, { nights: Number(e.target.value) })} className="w-32" /></div>
                  </div>
                ) : (
                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="space-y-1.5"><Label>{s.kind === "FLIGHT" ? "ایرلاین *" : "اپراتور / شرکت *"}</Label>
                      {s.kind === "FLIGHT" ? (
                        <Select value={s.airline ?? ""} onChange={(e) => patchSegment(s.key, { airline: e.target.value })}>
                          <option value="">انتخاب ایرلاین...</option>
                          {AIRLINES.map((a) => <option key={a} value={a}>{a}</option>)}
                        </Select>
                      ) : (
                        <Input value={s.airline ?? ""} onChange={(e) => patchSegment(s.key, { airline: e.target.value })} placeholder="مثلاً رجا / فدک" />
                      )}
                    </div>
                    <div className="space-y-1.5"><Label>مبدأ *</Label><Input placeholder="مثل تهران" value={s.originText ?? ""} onChange={(e) => patchSegment(s.key, { originText: e.target.value })} /></div>
                    <div className="space-y-1.5"><Label>مقصد *</Label><Input placeholder="مثل استانبول" value={s.destinationText ?? ""} onChange={(e) => patchSegment(s.key, { destinationText: e.target.value })} /></div>
                  </div>
                )}

                <div className="mt-3 grid gap-3 md:grid-cols-[160px_1fr]">
                  <div className="space-y-1.5"><Label>ارز قیمت</Label>
                    <Select value={segCur(s)} onChange={(e) => setSegPrice(s.key, e.target.value as TourCurrency, segAmt(s))}>
                      {curs.map((c) => <option key={c} value={c}>{currencyLabels[c]}</option>)}
                    </Select></div>
                  <div className="space-y-1.5"><Label>قیمت (هر نفر)</Label>
                    <MoneyInput value={segAmt(s)} onChange={(v) => setSegPrice(s.key, segCur(s), v)} suffix={currencyLabels[segCur(s)]} /></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}

/* ═══ ردیف‌های نرخ (مشترک) ═══ */
function RateRows({ curs, prices, onRate }: { curs: TourCurrency[]; prices: any; onRate: (c: TourCurrency, f: string, v: number) => void }) {
  return (
    <>
      {curs.map((cur) => (
        <div key={cur} className="mb-3 rounded-md border border-border/60 bg-muted/30 p-3">
          <p className="mb-2 text-xs font-bold text-primary">نرخ‌ها — {currencyLabel(cur)} ({cur})</p>
          <div className="grid gap-3 md:grid-cols-5">
            {RATE_TYPES.map((rt) => (
              <div key={rt.key} className="space-y-1">
                <Label className="text-[11px] font-bold text-muted-foreground">{rt.label}{rt.key === "DOUBLE" ? " *" : ""}</Label>
                <MoneyInput value={prices[cur]?.[rt.field] ?? 0} onChange={(v) => onRate(cur, rt.field, v)} suffix={currencyLabels[cur]} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  )
}
