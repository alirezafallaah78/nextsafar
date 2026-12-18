import { buildApiUrl } from "./config";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
export type SiteStats = Record<string, number>;

async function coreTourCount(): Promise<number | null> {
  for (const path of ["/tours/count", "/tours/stats"]) {
    try {
      const res = await fetch(`${API_BASE}${path}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) });
      if (!res.ok) continue;
      const j = (await res.json()) as { data?: Record<string, number> };
      const n = j?.data?.activeTours ?? j?.data?.selling ?? j?.data?.total;
      if (typeof n === "number") return n;
    } catch { /* تلاش بعدی */ }
  }
  try {
    const res = await fetch(`${API_BASE}/tours?limit=1`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const j = (await res.json()) as { meta?: { total?: number } };
    return j?.meta?.total ?? null;
  } catch { return null; }
}

async function wpCount(base: string): Promise<number | null> {
  try {
    const res = await fetch(buildApiUrl(`wp/v2/${base}?per_page=1&_fields=id`), {
      next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const total = res.headers.get("x-wp-total");
    return total ? parseInt(total, 10) : 0;
  } catch { return null; }
}

export async function getSiteStats(): Promise<SiteStats> {
  const candidates: Record<string, string[]> = {
    hotel: ["hotel", "hotels"],
    destination: ["destination", "destinations"],
    visa: ["visa", "visas"],
    travelguide: ["travelguide", "travelguides"],
    restaurant: ["restaurant", "restaurants"],
  };
  const [tours, ...rest] = await Promise.all([
    coreTourCount(),
    ...Object.values(candidates).map(async (bases) => {
      for (const b of bases) { const n = await wpCount(b); if (n !== null) return n; }
      return 0;
    }),
  ]);
  const out: SiteStats = { tour: tours ?? 0 };
  Object.keys(candidates).forEach((k, i) => { out[k] = rest[i] ?? 0; });
  return out;
}
