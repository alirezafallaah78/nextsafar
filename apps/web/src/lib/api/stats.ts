/* ═══════════════════════════════════════════════════════════
   آمار زنده سایت
   ۱) اول endpoint اختصاصی پلاگین (timeout ۳ ثانیه)
   ۲) فال‌بک: تست چند rest_base — همه با یک ددلاین مشترک ۶ ثانیه
═══════════════════════════════════════════════════════ */
import { buildApiUrl } from "./config";

export type SiteStats = Record<string, number>;

export async function getSiteStats(): Promise<SiteStats> {
  /* ─── روش ۱: endpoint اختصاصی ─── */
  try {
    const res = await fetch(buildApiUrl("nextsafar/v1/stats"), {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.counts) return data.counts as SiteStats;
    }
  } catch {
    /* رفت به فال‌بک */
  }

  /* ─── روش ۲: فال‌بک با ددلاین مشترک ───
     یک AbortSignal برای همه‌ی درخواست‌ها: بعد از ۶ ثانیه
     همه abort می‌شوند و شمارنده‌ها صفر می‌مانند. */
  const candidates: Record<string, string[]> = {
    hotel: ["hotel", "hotels"],
    destination: ["destination", "destinations"],
    tour: ["tour", "tours"],
    visa: ["visa", "visas"],
    travelguide: ["travelguide", "travelguides", "travel-guide"],
    restaurant: ["restaurant", "restaurants"],
  };

  const deadline = AbortSignal.timeout(6000);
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