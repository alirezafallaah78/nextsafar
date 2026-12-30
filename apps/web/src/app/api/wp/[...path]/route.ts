import { NextRequest, NextResponse } from "next/server";
import { buildApiUrl } from "@/lib/api/config";
import { RateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

type RouteCtx = { params: Promise<{ path: string[] }> };

const ALLOWED = [
  /^wp\/v2\/(hotel|hotels|destination|destinations|tour|tours|visa|visas|restaurant|restaurants|airport|airports|hospital|hospitals|travelguide|travelguides|travelnews|travelnews_category|travelnews_tag|posts|pages|media|categories|tags|hotel_category|destination_category|visa_category|tour_category)(\/[0-9]+)?$/,
  /^nextsafar\/v1\/(featured-hotels|stats|search)$/,
  /^nextsafar\/v1\/menus\/[a-zA-Z0-9_-]+$/,
  /^nextsafar\/v1\/map\/(config|entities|plan-entities|coords|nearby)$/,
];
const BLOCKED_QS = ["context", "password", "secret", "token", "key", "application_password", "_envelope"];
const limiter = new RateLimiter({ windowMs: 60_000, limit: 120, name: "wp-proxy" });

const MOCKS: Record<string, () => Promise<{ default: unknown }>> = {
  "wp/v2/hotel": () => import("@/data/mock/hotels.json"),
  "wp/v2/hotels": () => import("@/data/mock/hotels.json"),
  "wp/v2/destination": () => import("@/data/mock/destinations.json"),
  "wp/v2/destinations": () => import("@/data/mock/destinations.json"),
  "wp/v2/tour": () => import("@/data/mock/tourism.json"),
  "wp/v2/tours": () => import("@/data/mock/tourism.json"),
  "wp/v2/visa": () => import("@/data/mock/visas.json"),
  "wp/v2/visas": () => import("@/data/mock/visas.json"),
  "wp/v2/travelguide": () => import("@/data/mock/guides.json"),
  "wp/v2/travelguides": () => import("@/data/mock/guides.json"),
  "wp/v2/magazine/news": () => import("@/data/mock/news.json"),
  "nextsafar/v1/featured-hotels": () => import("@/data/mock/featured-hotels.json"),
};

const mockAllowed = () => process.env.NODE_ENV !== "production" && process.env.WP_ALLOW_MOCK === "1";

async function loadMock(endpoint: string, term: string | null): Promise<Response | null> {
  const loader = MOCKS[endpoint];
  if (!loader || !mockAllowed()) return null;
  try {
    const mod = await loader();
    const raw = (mod as { default?: unknown }).default ?? mod;
    let items = Array.isArray(raw) ? raw : [raw];
    if (term) {
      const q = term.toLowerCase();
      items = items.filter((it) => {
        const o = it as Record<string, unknown>;
        const t = o.title as { rendered?: string } | string | undefined;
        const title = typeof t === "string" ? t : t?.rendered ?? "";
        return [title, String(o.name ?? ""), String(o.slug ?? "")].join(" ").toLowerCase().includes(q);
      });
    }
    return NextResponse.json(items.slice(0, 10), {
      headers: { "X-Mock-Fallback": "true", "X-Robots-Tag": "noindex", "Cache-Control": "no-store" },
    });
  } catch { return null; }
}

export async function GET(req: NextRequest, ctx: RouteCtx) {
  const check = await limiter.check(`ip:${getClientIp(req)}`);
  if (!check.success) return rateLimitResponse(check);

  const { path } = await ctx.params;
  const endpoint = (path ?? []).join("/");
  if (!endpoint || endpoint.includes("..") || endpoint.includes("//") || /%2e|%2f/i.test(endpoint)) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "invalid path" } }, { status: 400 });
  }
  if (!ALLOWED.some((rx) => rx.test(endpoint))) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "unknown endpoint" } }, { status: 404 });
  }

  const qs = new URLSearchParams(req.nextUrl.searchParams);
  for (const bad of BLOCKED_QS) qs.delete(bad);
  const per = Number(qs.get("per_page") ?? "20");
  qs.set("per_page", String(Math.min(Number.isFinite(per) && per > 0 ? per : 20, 50)));
  const query = qs.toString();

  try {
    const res = await fetch(buildApiUrl(`${endpoint}${query ? `?${query}` : ""}`), {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    const body = await res.text();
    const headers: Record<string, string> = {
      "Content-Type": res.headers.get("content-type") ?? "application/json",
      "X-Robots-Tag": "noindex",
      "Cache-Control": res.ok ? "public, max-age=60, s-maxage=300" : "no-store",
    };
    /* ✅ برای Load-more اخبار: تعداد کل از WP */
    const wpTotal = res.headers.get("x-wp-total");
    const wpPages = res.headers.get("x-wp-totalpages");
    if (wpTotal) headers["X-WP-Total"] = wpTotal;
    if (wpPages) headers["X-WP-TotalPages"] = wpPages;

    return new NextResponse(body, { status: res.status, headers });
  } catch {
    const mock = await loadMock(endpoint, qs.get("search"));
    if (mock) return mock;
    return NextResponse.json({ success: false, error: { code: "UNAVAILABLE", message: "content backend unavailable" } },
      { status: 502, headers: { "X-Robots-Tag": "noindex" } });
  }
}

const denied = () =>
  NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "read-only proxy" } }, { status: 405 });
export const POST = denied;
export const PUT = denied;
export const PATCH = denied;
export const DELETE = denied;
