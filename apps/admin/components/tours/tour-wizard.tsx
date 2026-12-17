"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { apiError, createTourApi, getTourApi, updateTourApi } from "@/lib/tours-api"
import { buildPayload, emptyForm, formFromApi, priceUnits, SLUG_RE, type TourFormV2 } from "@/lib/tour-form"
import { TourFormTabs, TOUR_TABS, type TourTabId } from "./tour-form-tabs"
import { StepBasic } from "./steps/step-basic"
import { StepHotels } from "./steps/step-hotels"
import { StepDates } from "./steps/step-dates"
import { StepPricing } from "./steps/step-pricing"
import { StepItinerary } from "./steps/step-itinerary"
import { StepServices } from "./steps/step-services"

interface Props { mode: "create" | "edit"; tourId?: string }

export function TourWizard({ mode, tourId }: Props) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState<TourFormV2>(emptyForm())
  const [tab, setTab] = useState<TourTabId>("basic")
  const [loading, setLoading] = useState(mode === "edit")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (mode !== "edit" || !tourId) return
    ;(async () => {
      try {
        const t = await getTourApi(tourId)
        setForm(formFromApi(t))
      } catch (e) {
        toast({ title: "بارگذاری تور ناموفق", description: apiError(e), variant: "destructive" })
      } finally { setLoading(false) }
    })()
  }, [mode, tourId]) // eslint-disable-line react-hooks/exhaustive-deps

  const dualFixed = !!form.fixedPrimaryRates && !!form.secondaryCurrency && form.secondaryCurrency !== form.primaryCurrency;
  const rateCur = dualFixed ? form.secondaryCurrency! : form.primaryCurrency;
  const unitOk = (prices: any) => (prices[rateCur]?.doublePrice ?? 0) > 0;
  const fixedOk = !dualFixed || (form.fixedPrimaryRates!.doublePrice ?? 0) > 0;

  const completed: Record<TourTabId, boolean> = {
    basic: !!form.title.trim() && SLUG_RE.test(form.slug) && !!form.countryId,
    hotels: form.tourKind === "COMBINED"
      ? form.packages.length > 0 && form.packages.every((p) => p.slots.every(Boolean) && unitOk(p.prices)) && fixedOk
      : (form.tourKind === "CRUISE" || form.tourKind === "TRAIN")
        ? !!form.vehicleId && form.cabins.length > 0 && form.cabins.every((c) => unitOk(c.prices)) && fixedOk
        : form.hotels.length > 0 && form.hotels.every((h) => unitOk(h.prices)) && fixedOk,
    dates: form.dates.length > 0,
    pricing: priceUnits(form).length > 0,
    itinerary: form.itineraries.some((x) => x.title.trim()),
    services: form.services.some((x) => x.name.trim()),
  }

  const idx = TOUR_TABS.findIndex((t) => t.id === tab)

  const save = async () => {
    setSaving(true)
    try {
      const payload = buildPayload(form)
      if (mode === "create") await createTourApi(payload)
      else await updateTourApi(tourId!, payload)
      toast({ title: mode === "create" ? "تور ساخته شد" : "تور ذخیره شد" })
      router.push("/tours")
      router.refresh()
    } catch (e: any) {
      toast({ title: "ذخیره ناموفق", description: e?.message && !e?.response ? e.message : apiError(e), variant: "destructive" })
    } finally { setSaving(false) }
  }

  if (loading) {
    return <div className="space-y-4"><Skeleton className="h-12 w-full" /><Skeleton className="h-96 w-full rounded-lg" /></div>
  }

  const stepProps = { data: form, onChange: setForm }

  return (
    <div className="space-y-5">
      <TourFormTabs active={tab} completed={completed} onChange={setTab} />

      {tab === "basic" && <StepBasic {...stepProps} />}
      {tab === "hotels" && <StepHotels {...stepProps} />}
      {tab === "dates" && <StepDates {...stepProps} />}
      {tab === "pricing" && <StepPricing {...stepProps} />}
      {tab === "itinerary" && <StepItinerary {...stepProps} />}
      {tab === "services" && <StepServices {...stepProps} />}

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
        <Button variant="outline" className="rounded-sm" disabled={idx === 0} onClick={() => setTab(TOUR_TABS[idx - 1].id)}>
          <ArrowRight className="ml-2 h-4 w-4" />مرحله قبل
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="rounded-sm" onClick={save} disabled={saving}>
            <Save className="ml-2 h-4 w-4" />{saving ? "در حال ذخیره..." : "ذخیره"}
          </Button>
          {idx < TOUR_TABS.length - 1 ? (
            <Button className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark" onClick={() => setTab(TOUR_TABS[idx + 1].id)}>
              مرحله بعد<ArrowLeft className="mr-2 h-4 w-4" />
            </Button>
          ) : (
            <Button className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark" onClick={save} disabled={saving}>
              <Save className="ml-2 h-4 w-4" />{mode === "create" ? "ایجاد تور" : "ذخیره تغییرات"}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}