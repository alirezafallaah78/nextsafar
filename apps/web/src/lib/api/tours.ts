/**
 * لایه داده تور — از بک‌اند NestJS
 * BASE = NEXT_PUBLIC_API_URL (http://localhost:3000/api/v1)
 */
import { unstable_cache } from "next/cache";
import type {
  ApiTour,
  ApiTourDate,
  ApiToursResponse,
  ApiTourCategory,
  ApiTourDestination,
} from "@/types/tour";
import { tourDisplayPrice, minRateForCurrency, activeTourDates } from "@/lib/pricing/tour-rates";

const BACKEND =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

/* ═══ fetch با timeout + next cache ═══ */
async function fetchJson<T>(
  path: string,
  query: URLSearchParams = new URLSearchParams(),
): Promise<T | null> {
  try {
    const qs = query.toString();
    const url = `${BACKEND}${path}${qs ? `?${qs}` : ""}`;
    const res = await fetch(url, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      console.error(`[tours API] ${path} failed: ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`[tours API] ${path} error:`, err);
    return null;
  }
}

/* ═══ استخراج آرایه URL تصاویر ═══ */
export function extractTourImages(images: unknown): string[] {
  if (!Array.isArray(images)) return [];
  return images
    .map((f) => {
      if (typeof f === "string") return f;
      if (f && typeof f === "object") {
        return (f as { url?: string; src?: string }).url || (f as { src?: string }).src;
      }
      return "";
    })
    .filter((x): x is string => Boolean(x));
}

/* ═══ کمترین قیمت بزرگسال بین تاریخ‌های فعالِ آینده (مادر) ═══ */
export function minTourPrice(t: ApiTour, now: number = Date.now()): number {
  return tourDisplayPrice(t, now);
}

/* ═══ کمترین قیمت ارز دوم بین تاریخ‌های فعالِ آینده ═══ */
export function minTourSecondaryPrice(t: ApiTour, now: number = Date.now()): number {
  const sec = t.secondaryCurrency;
  if (!sec) return 0;
  return minRateForCurrency(t, sec, now);
}

/* ═══ نزدیک‌ترین تاریخ فعال در آینده ═══ */
export function nextTourDate(t: ApiTour, now: number = Date.now()): ApiTourDate | null {
  return activeTourDates(t, now)[0] || null;
}

/* ═══ خدمات شامل/غیرشامل ═══ */
export function splitTourServices(t: ApiTour) {
  const services = t.services || [];
  return {
    included: services.filter((s) => s.isIncluded),
    excluded: services.filter((s) => !s.isIncluded),
  };
}

/* ═══ تبدیل ApiTour به فرمت نمایشی (TourCard) ═══ */
export function toTourDisplay(t: ApiTour) {
  const price = minTourPrice(t);
  const images = extractTourImages(t.images);
  const nextDate = nextTourDate(t);

  return {
    slug: t.slug,
    title: t.title,
    image: images[0] || null,
    price: price,
    price_unit: t.primaryCurrency === "IRR" ? "تومان" : (t.primaryCurrency ?? "تومان"),
    duration_days: t.durationDays || (nextDate ? Math.ceil((new Date(nextDate.endDate).getTime() - new Date(nextDate.startDate).getTime()) / 86400000) : null),
    difficulty: "متوسط", // می‌تواند از meta یا دسته‌بندی استخراج شود
    category: t.category?.name || "تور",
    featured: false,
    destination: t.destination?.name || "",
    transport_type: t.transportType || "",
  };
}

/* ═══ دریافت لیست تورها (صفحه /tours) ═══ */
export const getTours = unstable_cache(
  async (params: {
    limit?: number;
    destination?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    startDateFrom?: string;
    startDateTo?: string;
    passengers?: number;
    category?: string;
  } = {}): Promise<ApiTour[]> => {
    const sp = new URLSearchParams();
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.destination) sp.set("destination", params.destination);
    if (params.search) sp.set("search", params.search);
    if (params.minPrice) sp.set("minPrice", String(params.minPrice));
    if (params.maxPrice) sp.set("maxPrice", String(params.maxPrice));
    if (params.category) sp.set("category", params.category);
    if (params.startDateFrom) sp.set("startDateFrom", params.startDateFrom);
    if (params.startDateTo) sp.set("startDateTo", params.startDateTo);
    if (params.passengers) sp.set("passengers", String(params.passengers));

    const json = await fetchJson<ApiToursResponse>("/tours", sp);
    if (!json?.success || !Array.isArray(json.data)) return [];
    return json.data;
  },
  ["tours-list"],
  { revalidate: 60, tags: ["tours"] },
);

/* ═══ دریافت یک تور (صفحه جزئیات) ═══ */
export const getTourBySlug = unstable_cache(
  async (slug: string): Promise<ApiTour | null> => {
    const json = await fetchJson<{ success: boolean; data: ApiTour }>(
      `/tours/${encodeURIComponent(slug)}`,
    );
    if (!json?.success) return null;
    return json.data;
  },
  ["tour-detail"],
  { revalidate: 60, tags: ["tours"] },
);

/* ═══ Helper برای generateStaticParams ═══ */
export async function getAllTourSlugs(): Promise<string[]> {
  const tours = await getTours({ limit: 100 });
  return tours.map((t) => t.slug);
}

export const TOUR_KIND_LABEL: Record<string, string> = { SINGLE: "تور تکی", COMBINED: "تور ترکیبی", CRUISE: "کشتی کروز", TRAIN: "قطار" };

export const tourNights = (t: ApiTour): number => t.durationNights ?? 0;

export const tourHasFlight = (t: ApiTour): boolean => (t.cruiseSegments || []).some((x) => x.kind === "FLIGHT") || /پرواز|هواپیما/.test(t.transportType || "");

export const tourHasHotel = (t: ApiTour): boolean => (t.hotelRelations || []).length > 0 || (t.hotelPackages || []).length > 0 || (t.cruiseSegments || []).some((x) => x.kind === "HOTEL");

export const tourHasTransfer = (t: ApiTour): boolean => (t.cruiseSegments || []).some((x) => x.kind === "TRANSFER");

export const tourMinRemaining = (t: ApiTour): number => { const r = activeTourDates(t).map((d) => d.remainingCapacity).filter((n) => n > 0); return r.length ? Math.min(...r) : 0; };

export const tourDiscountPct = (t: ApiTour): number => Number(t.discounts?.[t.primaryCurrency || "IRR"]) || 0;


/* ═══ تاکسونومی‌های تور (بنر دسته‌ها) — از بک‌اند NestJS ═══ */
export interface TourTaxonomyDestination extends ApiTourDestination {
  parentId?: string | null;
  kind?: string;
  children?: TourTaxonomyDestination[];
  tourCount?: number;
}
export interface TourTaxonomyCategory extends ApiTourCategory {
  tourCount?: number;
}
export interface TourTaxonomies {
  destinations: TourTaxonomyDestination[];
  categories: TourTaxonomyCategory[];
}

export const getTourTaxonomies = unstable_cache(
  async (): Promise<TourTaxonomies> => {
    /* ابتدا اندپوینت یکپارچهٔ taxonomies؛ در نبود آن فال‌بک به destinations + categories */
    const unified = await fetchJson<{
      success: boolean;
      data: { destinations?: unknown; categories?: unknown };
    }>("/tours/taxonomies");
    if (unified?.success && unified.data) {
      return {
        destinations: Array.isArray(unified.data.destinations)
          ? (unified.data.destinations as TourTaxonomyDestination[])
          : [],
        categories: Array.isArray(unified.data.categories)
          ? (unified.data.categories as TourTaxonomyCategory[])
          : [],
      };
    }
    const [dest, cats] = await Promise.all([
      fetchJson<{ success: boolean; data: unknown }>("/tours/destinations"),
      fetchJson<{ success: boolean; data: unknown }>("/tours/categories"),
    ]);
    return {
      destinations:
        dest?.success && Array.isArray(dest.data)
          ? (dest.data as TourTaxonomyDestination[])
          : [],
      categories:
        cats?.success && Array.isArray(cats.data)
          ? (cats.data as TourTaxonomyCategory[])
          : [],
    };
  },
  ["tour-taxonomies"],
  { revalidate: 300, tags: ["tours"] },
);

/** بنر هیروی صفحهٔ تورها: اولویت با دسته/مقصدی که slug آن tours است، وگرنه اولین بنر موجود */
export function pickTourHeroBanner(tax: TourTaxonomies): string {
  const root = [...tax.categories, ...tax.destinations].find(
    (x) => x.slug === "tours" || x.slug === "tour",
  );
  if (root?.banner) return root.banner;
  const cat = tax.categories.find((c) => c.banner);
  if (cat?.banner) return cat.banner;
  const dest = tax.destinations.find((d) => d.banner);
  return dest?.banner || "";
}
