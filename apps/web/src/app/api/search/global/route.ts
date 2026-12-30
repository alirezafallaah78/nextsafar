// NS-FIX-v1 — bilingual global search: WP (title + english meta) + backend tours
import { NextRequest, NextResponse } from "next/server";

const WP = (process.env.WORDPRESS_API_URL || process.env.WORDPRESS_URL || process.env.NEXT_PUBLIC_WP_URL || "http://localhost:8080").replace(/\/$/, "");
const CORE = (process.env.CORE_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 2) return NextResponse.json([]);
  const [wp, tours] = await Promise.allSettled([
    fetch(`${WP}/wp-json/nextsafar/v1/global-search?q=${encodeURIComponent(q)}&limit=12`, { next: { revalidate: 120 } }).then((r) => (r.ok ? r.json() : [])),
    fetch(`${CORE}/api/v1/tours?search=${encodeURIComponent(q)}&per_page=5`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null)),
  ]);
  const out: any[] = wp.status === "fulfilled" && Array.isArray(wp.value) ? [...wp.value] : [];
  if (tours.status === "fulfilled" && tours.value) {
    const rows = tours.value?.data?.data ?? tours.value?.data ?? [];
    if (Array.isArray(rows)) for (const t of rows.slice(0, 5)) {
      const title = t.title || t.name || "";
      if (!title.toLowerCase().includes(q.toLowerCase()) && !title.includes(q)) continue;
      out.push({ id: `tour-${t.id}`, title, url: `/tours/${t.slug}`, type: "post", subtype: "tour" });
    }
  }
  return NextResponse.json(out.slice(0, 15), { headers: { "Cache-Control": "public, s-maxage=120" } });
}
