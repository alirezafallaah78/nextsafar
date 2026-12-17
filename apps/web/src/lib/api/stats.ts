import { buildApiUrl } from "./config";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

export type SiteStats = Record<string, number>;

/* ═══ گرفتن تعداد تورهای فعال از بک‌اند اصلی (نه وردپرس) ═══ */
async function getActiveToursCount(signal: AbortSignal): Promise<number | null> {
  try {
    const res = await fetch(`${API_BASE}/tours?per_page=1`, {
      next: { revalidate: 3600 },
      signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.meta?.total ?? data?.total ?? null;
  } catch {
    return null;
  }
}

export async function getSiteStats(): Promise<SiteStats> {
  const deadline = AbortSignal.timeout(6000);

  /* ─── ۱) تورها از بک‌اند اصلی ─── */
  const toursCount = await getActiveToursCount(deadline);

  /* ─── ۲) بقیه شمارنده‌ها از وردپرس (fallback) ─── */
  const candidates: Record<string, string[]> = {
    hotel: ["hotel", "hotels"],
    destination: ["destination", "destinations"],
    visa: ["visa", "visas"],
    travelguide: ["travelguide", "travelguides", "travel-guide"],
    restaurant: ["restaurant", "restaurants"],
  };

  const out: SiteStats = {};
  await Promise.all(
    Object.entries(candidates).map(async ([key, bases]) => {
      for (const base of bases) {
        if (deadline.aborted) break;
        const n = await getCountByBase(base, deadline);
        if (n !== null) {
          out[key] = n;
          return;
        }
      }
      out[key] = 0;
    }),
  );

  /* تور را از نتیجهٔ بک‌اند پر می‌کنیم (اگر API در دسترس نبود = ۰) */
  out.tour = toursCount ?? 0;
  return out;
}

async function getCountByBase(
  base: string,
  signal: AbortSignal,
): Promise<number | null> {
  try {
    const res = await fetch(buildApiUrl(`wp/v2/${base}?per_page=1&_fields=id`), {
      next: { revalidate: 3600 },
      signal,
    });
    if (!res.ok) return null;
    const total = res.headers.get("x-wp-total");
    return total ? parseInt(total, 10) : 0;
  } catch {
    return null;
  }
}
