/* eslint-disable @typescript-eslint/no-explicit-any */
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";
const token = () => (typeof window !== "undefined" ? localStorage.getItem("admin_token") ?? localStorage.getItem("token") : null);
async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API}${path}`, { ...init, headers: { "Content-Type": "application/json", ...(token() ? { Authorization: `Bearer ${token()}` } : {}), ...(init?.headers ?? {}) } });
  const j = await r.json().catch(() => ({} as any));
  if (!r.ok || j?.success === false) throw new Error(j?.error?.message ?? j?.message ?? "خطا در ارتباط با سرور");
  return j as T;
}
export type TourCurrency = "IRR" | "USD" | "EUR" | "AED" | "TRY" | "GBP";
export const currencyLabels: Record<TourCurrency, string> = { IRR: "تومان", USD: "دلار", EUR: "یورو", AED: "درهم", TRY: "لیر", GBP: "پوند" };
export type TourKind = "SINGLE" | "COMBINED" | "CRUISE" | "TRAIN";
export type SegmentKind = "HOTEL" | "FLIGHT" | "TRAIN" | "TRANSFER";
export type RateField = "doublePrice" | "singlePrice" | "extraBedPrice" | "childNoBedPrice" | "infantPrice";

export interface Rates { doublePrice: number; singlePrice: number; extraBedPrice: number; childNoBedPrice: number; infantPrice: number }
export interface Vehicle { id: string; kind: "SHIP" | "TRAIN"; name: string; nameEn?: string | null; slug: string; operator?: string | null; featuredImage?: string | null; stars?: number | null }
export interface VehicleCabinType { id: string; vehicleId: string; name: string; code?: string | null; category: string; maxOccupancy?: number | null }
export interface VehicleDetail extends Vehicle { cabinTypes: VehicleCabinType[] }

export const listVehicles = (kind?: "SHIP" | "TRAIN") => req<{ data: Vehicle[] }>(`/admin/fleet/vehicles?limit=200&isActive=true${kind ? `&kind=${kind}` : ""}`).then((r) => r.data);
export const getVehicle = (id: string) => req<{ data: VehicleDetail }>(`/admin/fleet/vehicles/${id}`).then((r) => r.data);

export const listTours = (params = "") => req<{ data: any[]; meta: any }>(`/admin/tours?${params}`).then((r) => r);
export const getTour = (id: string) => req<{ data: any }>(`/admin/tours/${id}`).then((r) => r.data);
export const createTour = (p: any) => req<{ data: any }>("/admin/tours", { method: "POST", body: JSON.stringify(p) }).then((r) => r.data);
export const updateTour = (id: string, p: any) => req<{ data: any }>(`/admin/tours/${id}`, { method: "PATCH", body: JSON.stringify(p) }).then((r) => r.data);
export const deleteTour = (id: string) => req(`/admin/tours/${id}`, { method: "DELETE" });
export const changeTourStatus = (id: string, status: string) => req(`/admin/tours/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });

// نگاشت خروجی API → payload قابل ویرایش در UI
export function toViewModel(t: any) {
  const kind: TourKind = t.tourKind ?? "SINGLE";
  const hotels = (t.hotelRelations ?? []).map((hr: any) => ({
    key: hr.hotelId, hotelId: hr.hotelId, nights: hr.nights ?? 0, priority: hr.priority ?? 0,
    name: hr.hotel?.name ?? "", city: hr.hotel?.city, country: hr.hotel?.country, stars: hr.hotel?.stars, image: hr.hotel?.featuredImage,
    prices: Object.fromEntries((hr.prices ?? []).map((p: any) => [p.currency, { doublePrice: p.doublePrice ?? 0, singlePrice: p.singlePrice ?? 0, extraBedPrice: p.extraBedPrice ?? 0, childNoBedPrice: p.childNoBedPrice ?? 0, infantPrice: p.infantPrice ?? 0 }])),
  }));
  const packages = (t.hotelPackages ?? []).map((pk: any, i: number) => ({
    key: `pkg-${i + 1}`, label: pk.label ?? "", priority: pk.priority ?? i + 1,
    prices: Object.fromEntries((pk.prices ?? []).map((p: any) => [p.currency, { doublePrice: p.doublePrice ?? 0, singlePrice: p.singlePrice ?? 0, extraBedPrice: p.extraBedPrice ?? 0, childNoBedPrice: p.childNoBedPrice ?? 0, infantPrice: p.infantPrice ?? 0 }])),
    slots: (pk.items ?? []).sort((a: any, b: any) => a.place?.index - b.place?.index).map((it: any) => it.hotel ? { hotelId: it.hotelId, name: it.hotel.name, city: it.hotel.city, country: it.hotel.country, stars: it.hotel.stars, image: it.hotel.featuredImage } : null),
  }));
  const cabins = (t.cabinCategories ?? []).map((c: any, i: number) => ({
    key: `cabin-${i + 1}`, name: c.name, code: c.code ?? null, vehicleCabinTypeId: c.vehicleCabinTypeId ?? null, priority: c.priority ?? i + 1,
    prices: Object.fromEntries((c.prices ?? []).map((p: any) => [p.currency, { doublePrice: p.doublePrice ?? 0, singlePrice: p.singlePrice ?? 0, extraBedPrice: p.extraBedPrice ?? 0, childNoBedPrice: p.childNoBedPrice ?? 0, infantPrice: p.infantPrice ?? 0 }])),
  }));
  const segments = (t.cruiseSegments ?? []).map((s: any, i: number) => ({
    key: `seg-${i + 1}`, kind: (s.kind ?? "HOTEL") as SegmentKind, priority: s.priority ?? i + 1, label: s.label ?? null,
    destinationId: s.destinationId ?? null, destinationText: s.destinationText ?? null,
    hotelId: s.hotelId ?? null, hotel: s.hotel ?? null, nights: s.nights ?? 0,
    originText: s.originText ?? null, roundTrip: s.roundTrip ?? true,
    prices: Object.fromEntries((s.prices ?? []).map((p: any) => [p.currency, { doublePrice: p.doublePrice ?? 0, singlePrice: p.singlePrice ?? 0, extraBedPrice: p.extraBedPrice ?? 0, childNoBedPrice: p.childNoBedPrice ?? 0, infantPrice: p.infantPrice ?? 0 }])),
  }));
  return {
    id: t.id, title: t.title, slug: t.slug, tourKind: kind, status: t.status,
    description: t.description ?? null, shortDescription: t.shortDescription ?? null,
    categoryId: t.categoryId ?? null, destinationId: t.destinationId ?? null,
    placeCount: t.placeCount ?? 2, vehicleId: t.vehicleId ?? null, vehicleNights: t.vehicleNights ?? null, vehicle: t.vehicle ?? null,
    durationDays: t.durationDays ?? null, durationNights: t.durationNights ?? null, transportType: t.transportType ?? null, images: t.images ?? null,
    primaryCurrency: (t.primaryCurrency ?? "IRR") as TourCurrency, secondaryCurrency: t.secondaryCurrency ?? null, discounts: t.discounts ?? {},
    hotels, places: (t.places ?? []).map((p: any) => ({ key: `place-${p.index}`, index: p.index, destinationId: p.destinationId, nights: p.nights, label: p.label, countryId: p.destination?.parentId ?? p.destinationId, cityId: p.destination?.parentId ? p.destinationId : "" })),
    packages, cabins, segments,
    dates: (t.dates ?? []).map((d: any) => ({
      key: d.id ?? `date-${d.startDate}`, id: d.id, startDate: d.startDate?.slice(0, 10), endDate: d.endDate?.slice(0, 10),
      totalCapacity: d.totalCapacity, remainingCapacity: d.remainingCapacity, status: d.status, adjustments: d.adjustments ?? [],
    })),
    itineraries: (t.itineraries ?? []).map((i: any) => ({ key: i.id ?? `it-${i.dayNumber}`, dayNumber: i.dayNumber, title: i.title, description: i.description ?? "", order: i.order })),
    services: (t.services ?? []).map((s: any) => ({ key: s.id ?? `srv-${s.name}`, name: s.name, description: s.description ?? "", isIncluded: s.isIncluded ?? true })),
  };
}
