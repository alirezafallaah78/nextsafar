/**
 * لایه داده تور — از بک‌اند NestJS
 * BASE = NEXT_PUBLIC_API_URL (http://localhost:3000/api/v1)
 */
import { unstable_cache } from "next/cache";
import type {
  ApiTour,
  ApiTourDate,
  ApiToursResponse,
} from "@/types/tour";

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
    .filter(Boolean);
}

/* ═══ کمترین قیمت بزرگسال بین تاریخ‌های فعال ═══ */
/* ═══ کمترین قیمت بزرگسال بین تاریخ‌های فعال ═══ */
export function minTourPrice(t: ApiTour): number {
  const prices = (t.dates || [])
    .map((d) => Number(d.adultPrice) || 0)
    .filter((p) => p > 0);
  return prices.length ? Math.min(...prices) : 0;
}

/* ═══ کمترین قیمت بزرگسال برای ارز دوم (اگر وجود داشته باشد) ═══ */
export function minTourSecondaryPrice(t: ApiTour): number | null {
  if (!t.secondaryCurrency) return null;
  
  const prices = (t.dates || [])
    .map((d) => {
      if (d.computedPrices && typeof d.computedPrices === 'object') {
        const secondaryPrices = (d.computedPrices as any)[t.secondaryCurrency];
        if (secondaryPrices && typeof secondaryPrices === 'object' && 'adult' in secondaryPrices) {
          return Number(secondaryPrices.adult) || 0;
        }
      }
      return 0;
    })
    .filter((p) => p > 0);
  
  return prices.length ? Math.min(...prices) : null;
}

/* ═══ نزدیک‌ترین تاریخ فعال در آینده ═══ */
export function nextTourDate(t: ApiTour): ApiTourDate | null {
  const now = Date.now();
  const upcoming = (t.dates || [])
    .filter((d) => d.status === "ACTIVE" && new Date(d.startDate).getTime() > now)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  return upcoming[0] || null;
}

/* ═══ خدمات شامل/غیرشامل ═══ */
export function splitTourServices(t: ApiTour) {
  const services = t.services || [];
  return {
    included: services.filter((s) => s.isIncluded),
    excluded: services.filter((s) => !s.isIncluded),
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
  } = {}): Promise<ApiTour[]> => {
    const sp = new URLSearchParams();
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.destination) sp.set("destination", params.destination);
    if (params.search) sp.set("search", params.search);
    if (params.minPrice) sp.set("minPrice", String(params.minPrice));
    if (params.maxPrice) sp.set("maxPrice", String(params.maxPrice));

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