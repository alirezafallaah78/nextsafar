/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Rates, TourCurrency, TourKind, SegmentKind, RateField } from "./tours-api";
import { currencyLabels, toViewModel, type RateType } from "./tours-api";

export const RATE_TYPES: { key: RateType; field: RateField; minKey: string; label: string; short: string }[] = [
  { key: "DOUBLE", field: "doublePrice", minKey: "double", label: "دو تخته", short: "دبل" },
  { key: "SINGLE", field: "singlePrice", minKey: "single", label: "یک تخته", short: "سینگل" },
  { key: "EXTRA_BED", field: "extraBedPrice", minKey: "extraBed", label: "تخت اضافه / نفر سوم", short: "اضافه" },
  { key: "CHILD_NO_BED", field: "childNoBedPrice", minKey: "childNoBed", label: "کودک بدون تخت", short: "کودک" },
  { key: "INFANT", field: "infantPrice", minKey: "infant", label: "نوزاد", short: "نوزاد" },
];
export const PLACE_NIGHTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14];

export const emptyRates = (): Rates => ({ doublePrice: 0, singlePrice: 0, extraBedPrice: 0, childNoBedPrice: 0, infantPrice: 0 });
export const uid = () => Math.random().toString(36).slice(2, 10);

export interface FormHotel { key: string; hotelId: string; nights: number; priority?: number; name: string; city?: string | null; country?: string | null; stars?: number | null; image?: string | null; prices: Partial<Record<TourCurrency, Rates>> }
export interface FormPlace { key: string; index?: number; countryId: string; cityId: string; nights: number; label?: string | null; destinationId?: string | null }
export interface FormPackageSlot { hotelId: string; name: string; city?: string | null; country?: string | null; stars?: number | null; image?: string | null }
export interface FormPackage { key: string; label: string; priority?: number; slots: (FormPackageSlot | null)[]; prices: Partial<Record<TourCurrency, Rates>> }
export interface FormCabin { key: string; name: string; code?: string | null; vehicleCabinTypeId?: string | null; priority?: number; prices: Partial<Record<TourCurrency, Rates>> }
export interface FormSegment { key: string; kind: SegmentKind; priority?: number; label?: string | null; destinationId?: string | null; destinationText?: string | null; hotelId?: string | null; hotel?: any; nights: number; originText?: string | null; roundTrip: boolean; airline?: string; prices?: Partial<Record<TourCurrency, Rates>> }
export interface FormDate { key: string; id?: string; startDate: string; endDate: string; totalCapacity: number; remainingCapacity: number; status: string; adjustments: any[] }
export interface FormItinerary { key: string; dayNumber: number; title: string; description: string; order?: number }
export interface FormService { key?: string; id?: string; name: string; description: string; isIncluded: boolean; airline?: string }

export interface TourFormV2 {
  fixedPrimaryRates?: Rates | null;
  id?: string; title: string; slug: string; tourKind: TourKind; status?: string;
  countryId?: string; cityId?: string;
  description?: string | null; shortDescription?: string | null; categoryId?: string | null; destinationId?: string | null;
  placeCount: number; vehicleId?: string | null; vehicleNights?: number | null; vehicle?: any;
  durationDays?: number | null; durationNights?: number | null; transportType?: string | null; images?: any;
  primaryCurrency: TourCurrency; secondaryCurrency?: TourCurrency | null; discounts: Partial<Record<TourCurrency, number>>;
  hotels: FormHotel[]; places: FormPlace[]; packages: FormPackage[]; cabins: FormCabin[]; segments: FormSegment[];
  dates: FormDate[]; itineraries: FormItinerary[]; services: FormService[];
}

export const emptyTourForm = (primary: TourCurrency = "IRR"): TourFormV2 => ({
  title: "", slug: "", tourKind: "SINGLE", status: "DRAFT",
  description: null, shortDescription: null, categoryId: null, destinationId: null,
  placeCount: 2, vehicleId: null, vehicleNights: null, vehicle: null,
  durationDays: null, durationNights: null, transportType: null, images: [],
  primaryCurrency: primary, secondaryCurrency: null, discounts: {},
  hotels: [], places: [ { key: uid(), index: 1, countryId: "", cityId: "", nights: 2, label: null }, { key: uid(), index: 2, countryId: "", cityId: "", nights: 2, label: null } ],
  packages: [], cabins: [], segments: [], dates: [], itineraries: [], services: [],
});

export const activeCurrencies = (f: TourFormV2): TourCurrency[] => f.secondaryCurrency ? [f.primaryCurrency, f.secondaryCurrency] : [f.primaryCurrency];

export const priceUnits = (f: TourFormV2) => f.tourKind === "COMBINED" ? f.packages : f.tourKind === "SINGLE" ? f.hotels : f.cabins;

export const tourMins = (f: TourFormV2): Record<TourCurrency, Record<string, number>> => {
  const out = {} as Record<TourCurrency, Record<string, number>>;
  const units = priceUnits(f); const segSum: Record<string, Record<string, number>> = {};
  const zero = { doublePrice: 0, singlePrice: 0, extraBedPrice: 0, childNoBedPrice: 0, infantPrice: 0 };
  for (const cur of activeCurrencies(f)) {
    const isFixedPrimary = cur === f.primaryCurrency && !!f.fixedPrimaryRates;
    segSum[cur] = { double: 0, single: 0, extraBed: 0, childNoBed: 0, infant: 0 };
    for (const s of f.segments) {
      const p = s.prices?.[cur]; if (!p) continue;
      segSum[cur].double += p.doublePrice ?? 0; segSum[cur].single += p.singlePrice ?? 0;
      segSum[cur].extraBed += p.extraBedPrice ?? 0; segSum[cur].childNoBed += p.childNoBedPrice ?? 0; segSum[cur].infant += p.infantPrice ?? 0;
    }
    if (isFixedPrimary) { const fp = f.fixedPrimaryRates!; segSum[cur].double += fp.doublePrice ?? 0; segSum[cur].single += fp.singlePrice ?? 0; segSum[cur].extraBed += fp.extraBedPrice ?? 0; segSum[cur].childNoBed += fp.childNoBedPrice ?? 0; segSum[cur].infant += fp.infantPrice ?? 0; }
    const withCur = isFixedPrimary ? units : units.filter((u) => u.prices[cur]);
    out[cur] = { double: Infinity, single: Infinity, extraBed: Infinity, childNoBed: Infinity, infant: Infinity };
    for (const u of withCur) {
      const p = isFixedPrimary ? zero : (u.prices[cur] ?? zero);
      out[cur].double = Math.min(out[cur].double, (p.doublePrice ?? 0) + segSum[cur].double);
      out[cur].single = Math.min(out[cur].single, (p.singlePrice ?? 0) + segSum[cur].single);
      out[cur].extraBed = Math.min(out[cur].extraBed, (p.extraBedPrice ?? 0) + segSum[cur].extraBed);
      out[cur].childNoBed = Math.min(out[cur].childNoBed, (p.childNoBedPrice ?? 0) + segSum[cur].childNoBed);
      out[cur].infant = Math.min(out[cur].infant, (p.infantPrice ?? 0) + segSum[cur].infant);
    }
    for (const k of Object.keys(out[cur])) if (out[cur][k] === Infinity) out[cur][k] = segSum[cur][k];
  }
  return out;
};

export const fromPrice = (f: TourFormV2, cur: TourCurrency): number => {
  const m = tourMins(f)[cur]?.double ?? 0; const d = f.discounts[cur] ?? 0;
  return Math.round(m * (1 - d / 100));
};

export const nightsTotal = (f: TourFormV2) =>
  f.tourKind === "COMBINED" ? f.places.reduce((s, p) => s + p.nights, 0)
  : (f.tourKind === "CRUISE" || f.tourKind === "TRAIN") ? (f.vehicleNights ?? 0) + f.segments.filter((s) => s.kind === "HOTEL").reduce((s, x) => s + x.nights, 0)
  : f.durationNights ?? 0;

export const ensureCombined = (f: TourFormV2): TourFormV2 => {
  const n = Math.max(2, Math.min(6, f.placeCount || 2));
  const places = f.places.length === n ? f.places : Array.from({ length: n }, (_, i) => f.places[i] ?? { key: uid(), index: i + 1, countryId: "", cityId: "", nights: 2, label: null });
  const packages = f.packages.map((p) => p.slots.length === n ? p : { ...p, slots: Array.from({ length: n }, (_, i) => p.slots[i] ?? null) });
  return { ...f, placeCount: n, places, packages };
};

// تبدیل فرم → payload بک‌اند
export const buildPayload = (f: TourFormV2) => {
  const fixedActive = !!f.fixedPrimaryRates;
  const mkPrices = (prices: Partial<Record<TourCurrency, Rates>>) => Object.fromEntries(Object.entries(prices).map(([c, r]) => [c, { doublePrice: r?.doublePrice ?? 0, singlePrice: r?.singlePrice ?? 0, extraBedPrice: r?.extraBedPrice ?? 0, childNoBedPrice: r?.childNoBedPrice ?? 0, infantPrice: r?.infantPrice ?? 0 }]));
  const unitPrices = (prices: Partial<Record<TourCurrency, Rates>>) => {
    const p = { ...prices };
    if (fixedActive) delete p[f.primaryCurrency]; // منبع یکتا = نرخ ثابت؛ مقدار قدیمی ارسال نشود
    return mkPrices(p);
  };
  const hotels = f.tourKind === "SINGLE" ? f.hotels.map((h, i) => {
      const prices = { ...h.prices };
      if (fixedActive) {
        delete prices[f.primaryCurrency];
      } else if (f.secondaryCurrency && !prices[f.primaryCurrency]) {
        // تور دو ارزیِ قدیمی بدون نرخ ثابت: از اولین هتل کپی کن
        const firstHotelWithPrimary = f.hotels.find(hotel => hotel.prices[f.primaryCurrency]);
        if (firstHotelWithPrimary) {
          prices[f.primaryCurrency] = firstHotelWithPrimary.prices[f.primaryCurrency];
        }
      }
      return {
        hotelId: h.hotelId,
        nights: h.nights,
        priority: h.priority ?? i + 1,
        prices: mkPrices(prices)
      };
    }) : undefined;
  const places = f.tourKind === "COMBINED" ? f.places.map((p) => ({ destinationId: p.cityId || p.countryId || undefined, nights: p.nights, label: p.label ?? undefined })) : undefined;
  const packages = f.tourKind === "COMBINED" ? f.packages.map((pk, i) => ({
    priority: pk.priority ?? i + 1, label: pk.label || undefined, prices: unitPrices(pk.prices),
    items: pk.slots.map((s, j) => ({ placeIndex: j + 1, hotelId: s?.hotelId ?? "" })).filter((x) => x.hotelId),
  })) : undefined;
  const cabins = (f.tourKind === "CRUISE" || f.tourKind === "TRAIN") ? f.cabins.map((c, i) => ({
    name: c.name, code: c.code ?? undefined, vehicleCabinTypeId: c.vehicleCabinTypeId ?? undefined, priority: c.priority ?? i + 1, prices: unitPrices(c.prices),
  })) : undefined;
  const segments = f.segments.map((s, i) => {
    const sp: any = (s.prices && Object.keys(s.prices).length) ? mkPrices(s.prices) : undefined;
    if (sp && !sp[f.primaryCurrency]) { const first = Object.values(sp)[0]; if (first) sp[f.primaryCurrency] = first; }
    const label = [s.label, (s.kind === "FLIGHT" || s.kind === "TRAIN") && s.airline ? `ایرلاین/اپراتور: ${s.airline}` : ""].filter(Boolean).join(" — ") || undefined;
    return {
      kind: s.kind, priority: s.priority ?? i + 1, label, destinationId: s.destinationId ?? undefined,
      hotelId: s.hotelId ?? undefined, nights: s.kind === "HOTEL" ? s.nights : 0,
      originText: s.originText ?? undefined, destinationText: s.destinationText ?? undefined, roundTrip: s.roundTrip,
      prices: sp,
    };
  });
  const dates = f.dates.map((d) => ({
    startDate: d.startDate, endDate: d.endDate, totalCapacity: d.totalCapacity, remainingCapacity: d.remainingCapacity, status: d.status,
    adjustments: (d.adjustments ?? []).map((a: any) => ({
      hotelId: a.hotelId, packageIndex: a.packageIndex, cabinIndex: a.cabinIndex, segmentIndex: a.segmentIndex,
      currency: a.currency, rateType: a.rateType, delta: a.delta,
    })),
  }));
  return { fixedPrimaryRates: f.fixedPrimaryRates ?? undefined,
    title: f.title, slug: f.slug, tourKind: f.tourKind, status: f.status ?? "DRAFT",
    description: f.description ?? undefined, shortDescription: f.shortDescription ?? undefined,
    categoryId: f.categoryId ?? undefined, destinationId: f.destinationId || f.cityId || f.countryId || undefined,
    placeCount: f.tourKind === "COMBINED" ? f.placeCount : undefined,
    vehicleId: f.vehicleId ?? undefined, vehicleNights: (f.tourKind === "CRUISE" || f.tourKind === "TRAIN") ? (f.vehicleNights ?? undefined) : undefined,
    durationDays: f.durationDays ?? undefined, durationNights: f.durationNights ?? undefined, transportType: f.transportType ?? undefined,
    images: f.images ?? undefined, primaryCurrency: f.primaryCurrency, secondaryCurrency: f.secondaryCurrency ?? undefined, discounts: f.discounts,
    hotels, places, packages, cabins, segments, dates,
    itineraries: f.itineraries.map((i, idx) => ({ dayNumber: i.dayNumber, title: i.title, description: i.description ?? "", order: i.order ?? idx + 1 })),
    services: f.services.map((s) => ({ name: s.name, description: [s.description, s.airline ? `ایرلاین: ${s.airline}` : ""].filter(Boolean).join(" — "), isIncluded: s.isIncluded ?? true })),
  };
};


/* ═══ ثابت‌ها و توابع مورد استفاده stepها / wizard ═══ */
export const CURRENCIES: { value: TourCurrency; label: string }[] =
  (Object.keys(currencyLabels) as TourCurrency[]).map((c) => ({ value: c, label: currencyLabels[c] }));

export const PLACE_COUNTS: number[] = [2, 3, 4, 5, 6];

export const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "DRAFT", label: "پیش‌نویس" },
  { value: "READY", label: "آماده انتشار" },
  { value: "PUBLISHED", label: "منتشر شده" },
  { value: "SELLING", label: "در حال فروش" },
  { value: "SOLD_OUT", label: "تکمیل ظرفیت" },
  { value: "EXPIRED", label: "منقضی" },
  { value: "CANCELLED", label: "لغو شده" },
  { value: "INACTIVE", label: "غیرفعال" },
];

export const TOUR_KINDS: { value: TourKind; label: string }[] = [
  { value: "SINGLE", label: "تکی" },
  { value: "COMBINED", label: "ترکیبی (چند مکان)" },
  { value: "CRUISE", label: "کشتی کروز" },
  { value: "TRAIN", label: "قطار" },
];

export const TRANSPORT_TYPES: string[] = ["هوایی", "زمینی", "دریایی", "ریلی", "ترکیبی"];

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const latinSlug = (s: string): string =>
  s.trim().toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

export const currencyLabel = (cur: TourCurrency): string => currencyLabels[cur] ?? cur;

export const emptyForm = (primary: TourCurrency = "IRR"): TourFormV2 =>
  ({ ...emptyTourForm(primary), countryId: "", cityId: "" });

export const formFromApi = (t: any): TourFormV2 => {
  const vm: any = toViewModel(t);
  const dest = t?.destination;
  const countryId = dest?.parent?.id ?? dest?.id ?? "";
  const cityId = dest?.parent ? dest.id : "";
  return { ...vm, countryId, cityId, images: Array.isArray(vm.images) ? vm.images : [] };
};


