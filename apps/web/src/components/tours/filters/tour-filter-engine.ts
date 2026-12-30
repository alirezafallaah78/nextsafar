/**
 * موتور فیلتر تور — تنها منبع حقیقت برای گزینه‌ها، شمارش‌ها و اعمال فیلتر.
 * گزینه‌هایی که روی «همه‌ی تورها» صدق می‌کنند حذف می‌شوند (فیلتر بی‌فایده ممنوع).
 */
import * as faCal from "date-fns-jalali";
import type { ApiTour } from "@/types/tour";
import { faDigits } from "@/lib/api/hotels";
import { minTourPrice, tourNights, tourDiscountPct } from "@/lib/api/tours";

export type Availability = "any" | "available" | "limited";

export type TourFiltersState = {
  destinations: string[];
  categories: string[];
  months: string[];
  durations: string[];
  transports: string[];
  services: string[];
  hotelStars: string[];
  availability: Availability;
  departure: string;
  discountedOnly: boolean;
  priceRange: [number, number];
};

export const DEFAULT_TOUR_FILTERS: TourFiltersState = {
  destinations: [], categories: [], months: [], durations: [], transports: [],
  services: [], hotelStars: [], availability: "any", departure: "any",
  discountedOnly: false, priceRange: [0, 0],
};

export const DURATION_BUCKETS = [
  { id: "1-3", label: "۱ تا ۳ شب", min: 1, max: 3 },
  { id: "4-6", label: "۴ تا ۶ شب", min: 4, max: 6 },
  { id: "7-9", label: "۷ تا ۹ شب", min: 7, max: 9 },
  { id: "10+", label: "۱۰ شب و بیشتر", min: 10, max: 999 },
];

export const TRANSPORT_LABELS: Record<string, string> = {
  AIR: "هواپیما", TRAIN: "قطار", BUS: "اتوبوس", SHIP: "کشتی / کروز", VAN: "ون / خودرو",
};

export const SERVICE_LABELS: Record<string, string> = {
  GUIDE: "راهنمای تور", INSURANCE: "بیمه مسافرتی", BREAKFAST: "صبحانه", LUNCH: "ناهار",
  DINNER: "شام", TRANSFER: "ترانسفر", VISA: "ویزا", ENTRY: "ورودی اماکن", CITY: "گشت شهری",
  FLIGHT: "پرواز", HOTEL: "اقامت هتل",
};

export const STAR_LABELS: Record<string, string> = {
  "5": "۵ ستاره", "4": "۴ ستاره", "3": "۳ ستاره", "2": "۲ ستاره", "1": "۱ ستاره",
};

export const DEPARTURE_OPTIONS = [
  { value: "any", label: "هر زمان" },
  { value: "30", label: "تا ۳۰ روز" },
  { value: "60", label: "تا ۶۰ روز" },
  { value: "90", label: "تا ۹۰ روز" },
];

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  any: "همه", available: "ظرفیت دارد", limited: "ظرفیت محدود",
};

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

/* ───────── استخراج ویژگی‌های واقعی از داده ───────── */

export function upcomingDates(t: ApiTour, now: number) {
  return (t.dates ?? [])
    .filter((d) => d.status === "ACTIVE" && new Date(d.startDate).getTime() > now)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function monthKey(iso: string): string {
  try { return faCal.format(new Date(iso), "yyyy/MM"); } catch { return ""; }
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("/");
  const idx = Number(m) - 1;
  return `${MONTHS[idx] ?? m} ${faDigits(y ?? "")}`;
}

export function tourMonths(t: ApiTour, now: number): string[] {
  return Array.from(new Set(upcomingDates(t, now).map((d) => monthKey(d.startDate)).filter(Boolean)));
}

export function transportKeys(t: ApiTour): string[] {
  const out = new Set<string>();
  const raw = `${t.transportType ?? ""}`.toLowerCase();
  const segs = (t.cruiseSegments ?? []).map((s) => `${s.kind ?? ""}`.toUpperCase());
  const vehicle = `${t.vehicle?.kind ?? ""}`.toUpperCase();
  const kind = `${t.tourKind ?? ""}`.toUpperCase();

  if (/هواپیما|پرواز|flight|air/i.test(raw) || segs.includes("FLIGHT") || vehicle.includes("PLANE")) out.add("AIR");
  if (/قطار|train|rail/i.test(raw) || vehicle.includes("TRAIN") || kind === "TRAIN") out.add("TRAIN");
  if (/اتوبوس|bus|زمینی/i.test(raw) || vehicle.includes("BUS")) out.add("BUS");
  if (/کشتی|کروز|ship|cruise/i.test(raw) || vehicle.includes("SHIP") || kind === "CRUISE") out.add("SHIP");
  if (/ون|خودرو|سواری|van|car/i.test(raw) || vehicle.includes("VAN")) out.add("VAN");
  if (segs.includes("TRANSFER") && out.size === 0) out.add("VAN");
  return Array.from(out);
}

const SERVICE_RULES: Array<[string, RegExp]> = [
  ["GUIDE", /راهنما|لیدر|leader|guide/i],
  ["INSURANCE", /بیمه|insurance/i],
  ["BREAKFAST", /صبحانه|breakfast/i],
  ["LUNCH", /ناهار|ناحار|lunch/i],
  ["DINNER", /شام|dinner/i],
  ["TRANSFER", /ترانسفر|انتقال|transfer/i],
  ["VISA", /ویزا|visa/i],
  ["ENTRY", /ورودی|اماکن|بلیط بازدید|entrance/i],
  ["CITY", /گشت|شهرگردی|city tour/i],
  ["FLIGHT", /پرواز|هواپیما|flight/i],
  ["HOTEL", /هتل|اقامت|hotel/i],
];

export function serviceKeys(t: ApiTour): string[] {
  const out = new Set<string>();
  for (const s of t.services ?? []) {
    if (s.isIncluded === false) continue;
    const name = `${s.name ?? ""}`;
    for (const [key, rx] of SERVICE_RULES) if (rx.test(name)) out.add(key);
  }
  return Array.from(out);
}

export function starKeys(t: ApiTour): string[] {
  const out = new Set<string>();
  for (const rel of t.hotelRelations ?? []) {
    const s = Number(rel.hotel?.stars ?? 0);
    if (s >= 1 && s <= 5) out.add(String(Math.round(s)));
  }
  const v = Number(t.vehicle?.stars ?? 0);
  if (v >= 1 && v <= 5) out.add(String(Math.round(v)));
  return Array.from(out);
}

export function discountPct(t: ApiTour): number {
  return tourDiscountPct(t);
}

export function maxSeats(t: ApiTour, now: number): number {
  return upcomingDates(t, now).reduce((m, d) => Math.max(m, Number(d.remainingCapacity) || 0), 0);
}

export function hasLimitedSeat(t: ApiTour, now: number): boolean {
  return upcomingDates(t, now).some((d) => {
    const r = Number(d.remainingCapacity) || 0;
    return r > 0 && r <= 5;
  });
}

export function nextDeparture(t: ApiTour, now: number) {
  return upcomingDates(t, now)[0];
}

/* ───────── گزینه‌ها + شمارش واقعی ───────── */

export interface CountedOption { id: string; label: string; count: number }

export interface TourFilterOptions {
  total: number;
  destinations: CountedOption[];
  categories: CountedOption[];
  months: CountedOption[];
  durations: CountedOption[];
  transports: CountedOption[];
  services: CountedOption[];
  hotelStars: CountedOption[];
  availability: Array<{ value: Availability; label: string; count: number }>;
  showAvailability: boolean;
  discountedCount: number;
  showDiscount: boolean;
  showDeparture: boolean;
  bounds: [number, number];
  currency: string;
  step: number;
}

export function buildTourFilterOptions(tours: ApiTour[], now: number): TourFilterOptions {
  const total = tours.length;
  const useful = (list: CountedOption[]) => list.filter((o) => o.count > 0 && (total <= 1 || o.count < total));

  const named = (pick: (t: ApiTour) => { id: string; label: string } | null) => {
    const m = new Map<string, { label: string; count: number }>();
    for (const t of tours) {
      const v = pick(t);
      if (!v?.id) continue;
      const e = m.get(v.id) ?? { label: v.label, count: 0 };
      e.count++; m.set(v.id, e);
    }
    return Array.from(m.entries()).map(([id, v]) => ({ id, label: v.label, count: v.count }));
  };

  const tally = (pick: (t: ApiTour) => string[], labels: Record<string, string>) => {
    const m = new Map<string, number>();
    for (const t of tours) for (const k of new Set(pick(t))) m.set(k, (m.get(k) ?? 0) + 1);
    return Array.from(m.entries()).map(([id, count]) => ({ id, label: labels[id] ?? id, count }));
  };

  const destinations = useful(named((t) => (t.destination ? { id: t.destination.id, label: t.destination.name } : null)))
    .sort((a, b) => b.count - a.count);
  const categories = useful(named((t) => (t.category ? { id: t.category.id, label: t.category.name } : null)))
    .sort((a, b) => b.count - a.count);

  const months = useful(tally((t) => tourMonths(t, now), {}))
    .map((o) => ({ ...o, label: monthLabel(o.id) }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const durations = useful(
    DURATION_BUCKETS.map((b) => ({
      id: b.id,
      label: b.label,
      count: tours.filter((t) => { const n = tourNights(t); return n >= b.min && n <= b.max; }).length,
    })),
  );

  const transports = useful(tally(transportKeys, TRANSPORT_LABELS)).sort((a, b) => b.count - a.count);
  const services = useful(tally(serviceKeys, SERVICE_LABELS)).sort((a, b) => b.count - a.count);
  const hotelStars = useful(tally(starKeys, STAR_LABELS)).sort((a, b) => Number(b.id) - Number(a.id));

  const availableCount = tours.filter((t) => maxSeats(t, now) > 0).length;
  const limitedCount = tours.filter((t) => hasLimitedSeat(t, now)).length;
  const availability: Array<{ value: Availability; label: string; count: number }> = [
    { value: "any", label: AVAILABILITY_LABELS.any, count: total },
    { value: "available", label: AVAILABILITY_LABELS.available, count: availableCount },
    { value: "limited", label: AVAILABILITY_LABELS.limited, count: limitedCount },
  ];
  const showAvailability = total > 1 && (availableCount < total || (limitedCount > 0 && limitedCount < total));

  const discountedCount = tours.filter((t) => discountPct(t) > 0).length;
  const showDiscount = total > 1 && discountedCount > 0 && discountedCount < total;
  const showDeparture = total > 1 && tours.some((t) => upcomingDates(t, now).length > 0);

  const curMap = new Map<string, number>();
  for (const t of tours) { const c = t.primaryCurrency || "IRR"; curMap.set(c, (curMap.get(c) ?? 0) + 1); }
  const currency = Array.from(curMap.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "IRR";

  const prices = tours.filter((t) => (t.primaryCurrency || "IRR") === currency).map((t) => minTourPrice(t, now)).filter((p) => p > 0);
  const bounds: [number, number] = prices.length ? [Math.min(...prices), Math.max(...prices)] : [0, 0];
  const span = bounds[1] - bounds[0];
  let step = 1;
  if (span > 0) {
    const rawStep = span / 40;
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    step = Math.max(1, Math.round(rawStep / mag) * mag);
  }

  return {
    total, destinations, categories, months, durations, transports, services, hotelStars,
    availability, showAvailability, discountedCount, showDiscount, showDeparture, bounds, currency, step,
  };
}

/* ───────── اعمال فیلتر ───────── */

export interface MatchContext { now: number; currency: string; bounds: [number, number] }

export function priceFilterActive(f: TourFiltersState, bounds: [number, number]): boolean {
  return f.priceRange[1] > 0 && (f.priceRange[0] > bounds[0] || f.priceRange[1] < bounds[1]);
}

export function matchesTour(t: ApiTour, f: TourFiltersState, ctx: MatchContext): boolean {
  if (f.destinations.length && !f.destinations.includes(t.destination?.id ?? "")) return false;
  if (f.categories.length && !f.categories.includes(t.category?.id ?? "")) return false;

  if (f.months.length) {
    const ms = tourMonths(t, ctx.now);
    if (!f.months.some((m) => ms.includes(m))) return false;
  }

  if (f.durations.length) {
    const n = tourNights(t);
    const ok = f.durations.some((id) => {
      const b = DURATION_BUCKETS.find((x) => x.id === id);
      return !!b && n >= b.min && n <= b.max;
    });
    if (!ok) return false;
  }

  if (f.transports.length) {
    const ks = transportKeys(t);
    if (!f.transports.some((k) => ks.includes(k))) return false;
  }

  if (f.services.length) {
    const ks = serviceKeys(t);
    if (!f.services.every((k) => ks.includes(k))) return false;
  }

  if (f.hotelStars.length) {
    const ks = starKeys(t);
    if (!f.hotelStars.some((k) => ks.includes(k))) return false;
  }

  if (f.availability === "available" && maxSeats(t, ctx.now) <= 0) return false;
  if (f.availability === "limited" && !hasLimitedSeat(t, ctx.now)) return false;

  if (f.departure !== "any") {
    const nd = nextDeparture(t, ctx.now);
    if (!nd) return false;
    const days = (new Date(nd.startDate).getTime() - ctx.now) / 86400000;
    if (days > Number(f.departure)) return false;
  }

  if (f.discountedOnly && discountPct(t) <= 0) return false;

  if (priceFilterActive(f, ctx.bounds) && (t.primaryCurrency || "IRR") === ctx.currency) {
    const p = minTourPrice(t, ctx.now);
    if (p < f.priceRange[0] || p > f.priceRange[1]) return false;
  }

  return true;
}

export function sortTours(tours: ApiTour[], sort: string, now: number): ApiTour[] {
  const dep = (t: ApiTour) => nextDeparture(t, now)?.startDate ?? "9999";
  const by: Record<string, (a: ApiTour, b: ApiTour) => number> = {
    price_asc: (a, b) => (minTourPrice(a, now) || Infinity) - (minTourPrice(b, now) || Infinity),
    price_desc: (a, b) => (minTourPrice(b, now) || -Infinity) - (minTourPrice(a, now) || -Infinity),
    duration: (a, b) => tourNights(a) - tourNights(b),
    departure: (a, b) => dep(a).localeCompare(dep(b)),
    discount: (a, b) => discountPct(b) - discountPct(a),
    capacity: (a, b) => maxSeats(b, now) - maxSeats(a, now),
  };
  const fn = by[sort];
  return fn ? [...tours].sort(fn) : tours;
}

export function countActiveFilters(f: TourFiltersState, bounds: [number, number]): number {
  return (
    f.destinations.length + f.categories.length + f.months.length + f.durations.length +
    f.transports.length + f.services.length + f.hotelStars.length +
    (f.availability !== "any" ? 1 : 0) +
    (f.departure !== "any" ? 1 : 0) +
    (f.discountedOnly ? 1 : 0) +
    (priceFilterActive(f, bounds) ? 1 : 0)
  );
}
