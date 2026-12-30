"use client"

import { useEffect, useMemo, useState } from "react"
import { Label } from "@/components/ui/label"
import { faNum } from "@/lib/jalali"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { useToast } from "@/hooks/use-toast"
import { listCategories, listDestinations, type TourCategory, type TourDestination } from "@/lib/tour-taxonomies"
import { CURRENCIES, PLACE_COUNTS, STATUS_OPTIONS, TOUR_KINDS, TRANSPORT_TYPES, latinSlug, type TourFormV2 } from "@/lib/tour-form"
import type { TourCurrency } from "@/lib/tours-api"
import { apiError } from "@/lib/tours-api"
import { useAdminSiteCurrency } from "@/lib/site-currency"
import { ImageField } from "@/components/media/media-fields"

interface Props { data: TourFormV2; onChange: (f: TourFormV2) => void }

export function StepBasic({ data, onChange }: Props) {
  const { toast } = useToast()
  const { unit } = useAdminSiteCurrency()
  const [cats, setCats] = useState<TourCategory[]>([])
  const [dests, setDests] = useState<TourDestination[]>([])

  useEffect(() => {
    ;(async () => {
      try {
        const [c, d] = await Promise.all([listCategories(), listDestinations()])
        setCats(c); setDests(d)
      } catch (e) { toast({ title: "دریافت دسته/مقاصد ناموفق", description: apiError(e), variant: "destructive" }) }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const countries = useMemo(() => dests.filter((d) => d.kind === "COUNTRY" && !d.parentId), [dests])
  const cities = useMemo(() => dests.filter((d) => d.parentId === data.countryId), [dests, data.countryId])
  const set = (p: Partial<TourFormV2>) => onChange({ ...data, ...p })

  const onTitle = (v: string) => {
    const auto = latinSlug(v)
    const prevAuto = latinSlug(data.title)
    set({ title: v, slug: !data.slug || data.slug === prevAuto ? (auto || data.slug) : data.slug })
  }

  return (
    <div className="space-y-6">
      <Panel title="اطلاعات پایه" description="عنوان، نوع تور، مقصد (کشور/شهر) و دسته‌بندی">
        <div className="grid gap-5">
          {/* عنوان + slug */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-muted-foreground">عنوان تور *</Label>
              <Input value={data.title} onChange={(e) => onTitle(e.target.value)} placeholder="تور استانبول ۵ شب" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-muted-foreground">Slug (لاتین) *</Label>
              <Input dir="ltr" value={data.slug} onChange={(e) => set({ slug: e.target.value.trim() })} placeholder="istanbul-5n" />
            </div>
          </div>

          {/* نوع تور + کشور + شهر + دسته‌بندی (یک ردیف) */}
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-muted-foreground">نوع تور *</Label>
              <Select value={data.tourKind} onChange={(e) => set({ tourKind: e.target.value as any, placeCount: data.placeCount || 2 })}>
                {TOUR_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-muted-foreground">کشور *</Label>
              <Select value={data.countryId} onChange={(e) => set({ countryId: e.target.value, cityId: "" })}>
                <option value="">انتخاب کشور...</option>
                {countries.map((c) => <option key={c.id} value={c.id}>{c.name}{c.isDomestic ? " (داخلی)" : ""}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-muted-foreground">شهر (اختیاری)</Label>
              <Select value={data.cityId} onChange={(e) => set({ cityId: e.target.value })} disabled={!data.countryId}>
                <option value="">— کل کشور / چندشهری —</option>
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-muted-foreground">دسته‌بندی</Label>
              <Select value={data.categoryId ?? ""} onChange={(e) => set({ categoryId: e.target.value })}>
                <option value="">انتخاب دسته...</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
          </div>

          {/* تعداد مکان‌ها (فقط ترکیبی) + راهنما */}
          {data.tourKind === "COMBINED" && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-muted-foreground">تعداد مکان‌ها * (۲ تا ۶)</Label>
                <Select value={String(data.placeCount)} onChange={(e) => set({ placeCount: Number(e.target.value) })}>
                  {PLACE_COUNTS.map((n) => <option key={n} value={n}>{faNum(n)} مکان</option>)}
                </Select>
              </div>
              <p className="self-end text-xs text-muted-foreground">در مرحله «هتل‌ها» برای هر مکان یک هتل انتخاب می‌کنید و هر ردیف ترکیب، یک نرخ واحد دارد.</p>
            </div>
          )}
          {data.tourKind === "CRUISE" && (
            <p className="text-xs text-muted-foreground">در کروز، اتاق‌های کشتی + هتل‌های اختیاری + پرواز رفت‌وبرگشت را تنظیم می‌کنید.</p>
          )}

          {/* حمل‌ونقل + تعداد شب (فقط تور تکی) + وضعیت */}
          {data.tourKind === "SINGLE" ? (
            <div className="grid gap-5 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-muted-foreground">نوع تور (حمل‌ونقل)</Label>
                <Select value={data.transportType ?? ""} onChange={(e) => set({ transportType: e.target.value })}>
                  {TRANSPORT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-muted-foreground">تعداد شب *</Label>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={60}
                  value={data.durationNights ?? ""}
                  onChange={(e) => set({ durationNights: e.target.value ? Number(e.target.value) : null })}
                  placeholder="مثلاً ۵"
                />
                {!data.durationNights && <p className="text-[11px] text-amber-600">الزامی است</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-muted-foreground">وضعیت</Label>
                <Select value={data.status} onChange={(e) => set({ status: e.target.value as any })}>
                  {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-muted-foreground">نوع تور (حمل‌ونقل)</Label>
                <Select value={data.transportType ?? ""} onChange={(e) => set({ transportType: e.target.value })}>
                  {TRANSPORT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-muted-foreground">وضعیت</Label>
                <Select value={data.status} onChange={(e) => set({ status: e.target.value as any })}>
                  {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-muted-foreground">توضیح کوتاه</Label>
            <Input value={data.shortDescription ?? ""} onChange={(e) => set({ shortDescription: e.target.value })} placeholder="یک خط توضیح جذاب..." />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-muted-foreground">توضیحات کامل</Label>
            <textarea value={data.description ?? ""} onChange={(e) => set({ description: e.target.value })} rows={6}
              className="w-full rounded-md border border-input bg-background p-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30" />
          </div>
        </div>
      </Panel>

      <Panel title="عکس کاور تور" description="یک عکس کاور — در فرانت نمایش داده می‌شود">
        <ImageField label="عکس کاور" value={(data.images as string[])?.[0] ?? null} onChange={(v) => set({ images: v ? [v] : [] })} />
      </Panel>

      <Panel title="ارز تور" description="ارز اصلی الزامی است؛ در صورت نیاز ارز دوم را فعال کنید (نرخ‌ها دو ردیفی می‌شوند)">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-muted-foreground">ارز اصلی *</Label>
            <Select value={data.primaryCurrency}
              onChange={(e) => {
                const v = e.target.value as TourCurrency
                set({ primaryCurrency: v, secondaryCurrency: data.secondaryCurrency === v ? null : data.secondaryCurrency })
              }}>
              {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.value === "IRR" ? (unit === "toman" ? "تومان" : "ریال") : c.label} ({c.value})</option>)}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-muted-foreground">ارز دوم (اختیاری)</Label>
            <Select value={data.secondaryCurrency ?? ""} onChange={(e) => set({ secondaryCurrency: (e.target.value || null) as TourCurrency | null })}>
              <option value="">ندارد</option>
              {CURRENCIES.filter((c) => c.value !== data.primaryCurrency).map((c) => <option key={c.value} value={c.value}>{c.label} ({c.value})</option>)}
            </Select>
          </div>
        </div>
      </Panel>
    </div>
  )
}
