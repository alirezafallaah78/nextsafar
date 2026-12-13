import { NextRequest, NextResponse } from "next/server";

type RouteCtx = { params: Promise<{ path: string[] }> };

/* ═══ WP Proxy با Mock Fallback ═══
   1. ابتدا تلاش می‌کند به WP واقعی proxy کند
   2. اگر WP در دسترس نباشد (ECONNREFUSED/timeout)، mock data برمی‌گرداند
   3. این کار dev بدون WP را ممکن و production را resilient می‌کند */

/* ═══ Mock data map ═══
   ساختار: { [endpoint]: mockFile }
   همه mock files در /src/data/mock/ هستند */
const MOCK_MAP: Record<string, string> = {
  "wp/v2/hotels": "hotels.json",
  "wp/v2/hotel": "hotels.json",
  "wp/v2/destinations": "destinations.json",
  "wp/v2/destination": "destinations.json",
  "wp/v2/tours": "tourism.json",
  "wp/v2/tour": "tourism.json",
  "wp/v2/visas": "visas.json",
  "wp/v2/visa": "visas.json",
  "wp/v2/restaurants": "restaurants.json",
  "wp/v2/restaurant": "restaurants.json",
  "wp/v2/airports": "airports.json",
  "wp/v2/airport": "airports.json",
  "wp/v2/hospitals": "hospitals.json",
  "wp/v2/hospital": "hospitals.json",
  "wp/v2/travelguides": "guides.json",
  "wp/v2/travelguide": "guides.json",
  "wp/v2/travel-news": "news.json",
  "nextsafar/v1/stats": "stats.json",
  "nextsafar/v1/featured-hotels": "featured-hotels.json",
  "nextsafar/v1/menus/mainmenu": "menus.json",
  "nextsafar/v1/menus/secmenu": "menus.json",
  "nextsafar/v1/menus/mobilemenu": "menus.json",
};

async function loadMock(endpoint: string): Promise<Response | null> {
  const mockFile = MOCK_MAP[endpoint];
  if (!mockFile) return null;

  try {
    const mockPath = new URL(
      `../../../../data/mock/${mockFile}`,
      import.meta.url,
    );
    const data = await import(/* @vite-ignore */ mockPath.pathname);
    const items = data.default || data;

    // اگر query string ?search= دارد، filter کن
    const search = new URLSearchParams(endpoint).get("search");
    let filtered = Array.isArray(items) ? items : [items];
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter(
        (item: any) =>
          item.title?.toLowerCase().includes(term) ||
          item.name?.toLowerCase().includes(term) ||
          item.slug?.toLowerCase().includes(term),
      );
    }

    return NextResponse.json(
      Array.isArray(items) ? filtered.slice(0, 10) : items,
      {
        headers: {
          "X-Mock-Fallback": "true",
          "Cache-Control": "public, max-age=300",
        },
      },
    );
  } catch {
    return null;
  }
}

async function proxy(
  req: NextRequest,
  method: string,
  ctx: RouteCtx,
) {
  const { path } = await ctx.params;
  const endpoint = path.join("/");
  const qs = req.nextUrl.search;

  const wpBase =
    process.env.WP_API_URL ||
    process.env.NEXT_PUBLIC_WP_API_URL ||
    "http://nextsafar.local/wp-json";

  /* مرحله ۱: تلاش برای proxy به WP */
  try {
    const headers: Record<string, string> = {};
    if (req.headers.get("cookie")) {
      headers.Cookie = req.headers.get("cookie")!;
    }
    if (req.headers.get("content-type")) {
      headers["Content-Type"] = req.headers.get("content-type")!;
    }

    let body: BodyInit | undefined;
    if (method !== "GET") {
      body = await req.text();
    }

    const res = await fetch(`${wpBase}/${endpoint}${qs}`, {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(3000),
    });

    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, {
      status: res.status,
      headers: { "X-WP-Proxy": "true" },
    });
  } catch (err) {
    /* مرحله ۲: fallback به mock data */
    console.warn(`[wp-proxy] ${endpoint}: WP unavailable, using mock`);
    const mock = await loadMock(endpoint);
    if (mock) return mock;

    /* مرحله ۳: اگر mock هم نبود، 502 برگردان */
    return NextResponse.json(
      { ok: false, error: "backend_unavailable", endpoint },
      { status: 502 },
    );
  }
}

export const GET = (r: NextRequest, c: RouteCtx) => proxy(r, "GET", c);
export const POST = (r: NextRequest, c: RouteCtx) => proxy(r, "POST", c);
export const DELETE = (r: NextRequest, c: RouteCtx) => proxy(r, "DELETE", c);