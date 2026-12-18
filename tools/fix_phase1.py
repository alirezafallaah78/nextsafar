#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""NextSafar — Phase 1 hardening (idempotent). از ریشه‌ی monorepo اجرا شود."""
import os, re, sys, json, subprocess, pathlib

ROOT = pathlib.Path.cwd()
if not (ROOT / "apps/web/src").is_dir():
    sys.exit("❌ از ریشه‌ی ریپو اجرا کن (جایی که apps/web وجود دارد).")

REPORT = []
def ok(m):   REPORT.append(("OK", m));   print("  ✅", m)
def skip(m): REPORT.append(("SKIP", m)); print("  ⏭️ ", m)
def warn(m): REPORT.append(("WARN", m)); print("  ⚠️ ", m)

def write(p, s):
    f = ROOT / p
    f.parent.mkdir(parents=True, exist_ok=True)
    if f.exists() and f.read_text(encoding="utf-8") == s:
        skip(p + " (بدون تغییر)"); return
    f.write_text(s, encoding="utf-8"); ok(p)

WRITES, PATCHES, REGEXES = {}, [], []

# ═══════════ F01: گارد CSRF ═══════════
WRITES["apps/web/src/lib/security/origin-guard.ts"] = r"""import { NextResponse } from "next/server";

/** جلوگیری از CSRF: فقط Origin هم‌مبدأ مجاز است. */
export function assertSameOrigin(req: Request): Response | null {
  const origin = req.headers.get("origin");
  if (!origin) return null;
  const allowed = new Set<string>();
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) { allowed.add("https://" + host); allowed.add("http://" + host); }
  for (const key of ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_FRONTEND_URL"]) {
    const v = process.env[key];
    if (v) { try { allowed.add(new URL(v).origin); } catch { /* noop */ } }
  }
  let got = "";
  try { got = new URL(origin).origin; } catch { got = origin; }
  if (allowed.has(got)) return null;
  return NextResponse.json(
    { success: false, error: { code: "FORBIDDEN", message: "Cross-origin request blocked" } },
    { status: 403 },
  );
}

/** سقف اندازه‌ی body */
export async function readJsonLimited(req: Request, maxBytes = 50_000): Promise<Record<string, unknown> | null> {
  const len = Number(req.headers.get("content-length") || "0");
  if (len > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try { return JSON.parse(text) as Record<string, unknown>; } catch { return null; }
}
"""

# ═══════════ F02: Rate limit ═══════════
WRITES["apps/web/src/lib/rate-limit.ts"] = r"""/**
 * Upstash/Redis REST اگر ست شده باشد (چند-instance safe)، وگرنه حافظه‌ی process + هشدار.
 * IP فقط از trusted proxy گرفته می‌شود (TRUST_PROXY_HOPS، پیش‌فرض ۱).
 */
export interface RateLimitResult { success: boolean; remaining: number; reset: number; limit: number }
export interface RateLimitOptions { windowMs: number; limit: number; name?: string }

const REST_URL = process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const REDIS_ON = Boolean(REST_URL && REST_TOKEN);
let warned = false;

async function redisHit(key: string, windowMs: number): Promise<{ count: number; pttl: number } | null> {
  try {
    const res = await fetch(`${REST_URL}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${REST_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", key], ["PTTL", key]]),
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    const out = (await res.json()) as Array<{ result?: number }>;
    const count = Number(out?.[0]?.result ?? 0);
    let pttl = Number(out?.[1]?.result ?? -1);
    if (count > 0 && pttl < 0) {
      await fetch(`${REST_URL}/pexpire/${encodeURIComponent(key)}/${windowMs}`, {
        headers: { Authorization: `Bearer ${REST_TOKEN}` }, cache: "no-store",
        signal: AbortSignal.timeout(1500),
      }).catch(() => null);
      pttl = windowMs;
    }
    return { count, pttl: pttl > 0 ? pttl : windowMs };
  } catch { return null; }
}

export class RateLimiter {
  private hits = new Map<string, { count: number; expires: number }>();
  private readonly name: string;
  constructor(private options: RateLimitOptions) {
    this.name = options.name ?? "default";
    if (!REDIS_ON && !warned && process.env.NODE_ENV === "production") {
      warned = true;
      console.warn("[rate-limit] Redis تنظیم نشده — rate limit فقط per-instance است.");
    }
    const t = setInterval(() => this.cleanup(), 10 * 60 * 1000);
    if (t && typeof t === "object" && "unref" in t) (t as NodeJS.Timeout).unref();
  }

  private memory(key: string): RateLimitResult {
    const now = Date.now();
    const r = this.hits.get(key);
    if (!r || r.expires < now) {
      this.hits.set(key, { count: 1, expires: now + this.options.windowMs });
      return { success: true, remaining: this.options.limit - 1, reset: now + this.options.windowMs, limit: this.options.limit };
    }
    if (r.count >= this.options.limit) return { success: false, remaining: 0, reset: r.expires, limit: this.options.limit };
    r.count++;
    return { success: true, remaining: this.options.limit - r.count, reset: r.expires, limit: this.options.limit };
  }

  async check(key: string): Promise<RateLimitResult> {
    const full = `rl:${this.name}:${key}`;
    if (REDIS_ON) {
      const hit = await redisHit(full, this.options.windowMs);
      if (hit) {
        return { success: hit.count <= this.options.limit, remaining: Math.max(0, this.options.limit - hit.count), reset: Date.now() + hit.pttl, limit: this.options.limit };
      }
    }
    return this.memory(full);
  }

  private cleanup() { const now = Date.now(); for (const [k, v] of this.hits) if (v.expires < now) this.hits.delete(k); }
  reset(key: string) { this.hits.delete(`rl:${this.name}:${key}`); }
}

export function getClientIp(request: Request): string {
  const hops = Math.max(0, Number(process.env.TRUST_PROXY_HOPS ?? 1));
  if (hops === 0) return "local";
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    return parts[Math.max(0, parts.length - hops)] || "unknown";
  }
  return request.headers.get("x-real-ip") || request.headers.get("cf-connecting-ip") || "unknown";
}

export function rateLimitResponse(result: RateLimitResult): Response {
  const retryAfter = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));
  return new Response(
    JSON.stringify({ success: false, error: { code: "RATE_LIMIT_EXCEEDED", message: `تعداد درخواست بیش از حد مجاز. ${retryAfter} ثانیه بعد تلاش کنید.` }, retry_after: retryAfter }),
    { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(retryAfter), "X-RateLimit-Limit": String(result.limit), "X-RateLimit-Remaining": "0", "X-RateLimit-Reset": String(result.reset) } },
  );
}
"""

# ═══════════ F03: پروکسی WP فقط خواندنی ═══════════
WRITES["apps/web/src/app/api/wp/[...path]/route.ts"] = r"""import { NextRequest, NextResponse } from "next/server";
import { buildApiUrl } from "@/lib/api/config";
import { RateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

type RouteCtx = { params: Promise<{ path: string[] }> };

const ALLOWED = [
  /^wp\/v2\/(hotel|hotels|destination|destinations|tour|tours|visa|visas|restaurant|restaurants|airport|airports|hospital|hospitals|travelguide|travelguides|travel-news|news|posts|pages|media|categories|tags|hotel_category|destination_category|visa_category|tour_category)(\/[0-9]+)?$/,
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
  "wp/v2/travel-news": () => import("@/data/mock/news.json"),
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
    return new NextResponse(body, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("content-type") ?? "application/json",
        "X-Robots-Tag": "noindex",
        "Cache-Control": res.ok ? "public, max-age=60, s-maxage=300" : "no-store",
      },
    });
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
"""

# ═══════════ F04: لید ═══════════
WRITES["apps/web/src/app/api/leads/route.ts"] = r"""import { NextResponse } from "next/server";
import { buildApiUrl } from "@/lib/api/config";
import { RateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { assertSameOrigin, readJsonLimited } from "@/lib/security/origin-guard";

const limiter = new RateLimiter({ windowMs: 60 * 60 * 1000, limit: 5, name: "leads" });
const SOURCES = new Set(["home-price-alert", "tour-request", "hotel-request", "visa-request", "consult"]);

export async function POST(req: Request) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;
  const rl = await limiter.check(`ip:${getClientIp(req)}`);
  if (!rl.success) return rateLimitResponse(rl);

  const body = await readJsonLimited(req, 10_000);
  if (!body) return NextResponse.json({ ok: false, message: "درخواست نامعتبر است." }, { status: 400 });
  if (String(body.website ?? "").trim() !== "") return NextResponse.json({ ok: true }); // honeypot

  const contact = String(body.contact ?? "").trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const isMobile = /^(\+98|98|0)?9\d{9}$/.test(contact.replace(/[\s-]/g, ""));
  if (!isEmail && !isMobile) {
    return NextResponse.json({ ok: false, message: "ایمیل یا شماره موبایل معتبر وارد کن." }, { status: 422 });
  }
  const source = SOURCES.has(String(body.source)) ? String(body.source) : "home-price-alert";

  try {
    const res = await fetch(buildApiUrl("nextsafar/v1/leads"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contact, type: isEmail ? "email" : "mobile", source }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error("upstream");
    const data = (await res.json()) as { duplicate?: boolean };
    return NextResponse.json({ ok: true, duplicate: Boolean(data.duplicate) });
  } catch {
    return NextResponse.json({ ok: false, message: "خطا در ارتباط با سرور؛ دوباره تلاش کن." }, { status: 502 });
  }
}
"""

# ═══════════ F05: علاقه‌مندی‌ها ═══════════
WRITES["apps/web/src/app/api/favorites/sync/route.ts"] = r"""import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { buildApiUrl } from "@/lib/api/config";
import { SESSION_COOKIE } from "@/lib/api/auth-config";
import { RateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { assertSameOrigin, readJsonLimited } from "@/lib/security/origin-guard";

const WP_ROUTE = "/nextsafar/v1/account/hotel-favorites";
const MAX_ITEMS = 200;
const limiter = new RateLimiter({ windowMs: 60_000, limit: 30, name: "favorites" });

type FavItem = { key: string; ts?: number };

async function token(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

function sanitize(input: unknown): FavItem[] {
  if (!Array.isArray(input)) return [];
  const out: FavItem[] = [];
  for (const raw of input.slice(0, MAX_ITEMS)) {
    if (!raw || typeof raw !== "object") continue;
    const o = raw as Record<string, unknown>;
    const key = typeof o.key === "string" ? o.key.slice(0, 120) : "";
    if (!key) continue;
    out.push({ key, ts: Number(o.ts) || 0 });
  }
  return out;
}

export async function POST(req: NextRequest) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;
  const rl = await limiter.check(`ip:${getClientIp(req)}`);
  if (!rl.success) return rateLimitResponse(rl);

  const t = await token();
  if (!t) return NextResponse.json({ ok: false, guest: true, items: [] }, { status: 401 });

  const body = await readJsonLimited(req, 50_000);
  if (!body) return NextResponse.json({ ok: false, message: "payload نامعتبر" }, { status: 400 });
  const clientItems = sanitize(body.items);
  const headers = { "Content-Type": "application/json", "x-ns-session": t };

  try {
    const currentRes = await fetch(buildApiUrl(WP_ROUTE), { headers, cache: "no-store", signal: AbortSignal.timeout(6000) });
    const currentData = currentRes.ok ? ((await currentRes.json().catch(() => null)) as { items?: unknown } | null) : null;
    const merged = new Map<string, FavItem>();
    for (const item of sanitize(currentData?.items)) merged.set(item.key, item);
    for (const item of clientItems) {
      const prev = merged.get(item.key);
      if (!prev || (item.ts ?? 0) > (prev.ts ?? 0)) merged.set(item.key, item);
    }
    const items = Array.from(merged.values()).slice(0, MAX_ITEMS);
    const saveRes = await fetch(buildApiUrl(WP_ROUTE), {
      method: "POST", headers, body: JSON.stringify({ items }), cache: "no-store", signal: AbortSignal.timeout(6000),
    });
    if (!saveRes.ok) return NextResponse.json({ ok: false, guest: saveRes.status === 401, items: [] }, { status: 502 });
    const saved = (await saveRes.json()) as { items?: unknown };
    const serverItems = sanitize(saved.items);
    return NextResponse.json({ ok: true, items: serverItems.length ? serverItems : items });
  } catch {
    return NextResponse.json({ ok: false, guest: false, items: [] }, { status: 502 });
  }
}

export async function GET() {
  const t = await token();
  if (!t) return NextResponse.json({ ok: false, guest: true, items: [] }, { status: 401 });
  try {
    const r = await fetch(buildApiUrl(WP_ROUTE), { headers: { "x-ns-session": t }, cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!r.ok) return NextResponse.json({ ok: false, items: [] }, { status: 502 });
    const data = (await r.json()) as { items?: unknown };
    return NextResponse.json({ ok: true, items: sanitize(data.items) });
  } catch {
    return NextResponse.json({ ok: false, items: [] }, { status: 502 });
  }
}
"""

# ═══════════ F06: هلپر قیمت ═══════════
WRITES["apps/web/src/lib/pricing/tour-rates.ts"] = r"""/**
 * تنها نقطه‌ی محاسبه‌ی نرخ نمایشی تور در فرانت.
 * قاعده‌ی بک‌اند: computedPrices خام است، ولی adultPrice/singlePrice/childPrice/infantPrice
 * روی TourDate از قبل تخفیف خورده‌اند (رفع باگ تخفیف دوباره).
 * TODO(معماری): با اضافه‌شدن finalPrices در Node Core این فایل حذف می‌شود.
 */
import type { ApiTourDate } from "@/types/tour";

export const RATE_KEYS = ["double", "single", "extraBed", "childNoBed", "infant"] as const;
export type RateKey = (typeof RATE_KEYS)[number];

const STORED_FIELD: Record<RateKey, "adultPrice" | "singlePrice" | "childPrice" | "infantPrice" | null> = {
  double: "adultPrice", single: "singlePrice", extraBed: null, childNoBed: "childPrice", infant: "infantPrice",
};

export function applyDiscount(value: number, percent: number): number {
  const p = Number(percent) || 0;
  return Math.round((Number(value) || 0) * (1 - p / 100));
}

export function finalRate(d: ApiTourDate | undefined, currency: string, key: RateKey, discountPct: number): number {
  if (!d) return 0;
  const cp = d.computedPrices?.[currency] as Record<string, number | undefined> | undefined;
  const raw = Number(cp?.[key]) || 0;
  if (raw > 0) return applyDiscount(raw, discountPct);
  const field = STORED_FIELD[key];
  return field ? Number(d[field]) || 0 : 0;
}
"""

# ═══════════ F07: پنل رزرو تور ═══════════
WRITES["apps/web/src/components/tours/TourBookingPanel.tsx"] = r""""use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Users, BadgePercent, Home } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";
import { finalRate, RATE_KEYS } from "@/lib/pricing/tour-rates";
import type { ApiTour } from "@/types/tour";

const CUR: Record<string, string> = { IRR: "تومان", USD: "دلار", EUR: "یورو", AED: "درهم", TRY: "لیر", GBP: "پوند" };
const LABEL: Record<string, string> = { double: "دبل / نفر", single: "سنگل", extraBed: "تخت اضافه", childNoBed: "کودک بدون تخت", infant: "نوزاد" };

export default function TourBookingPanel({ tour }: { tour: ApiTour }) {
  const [mounted, setMounted] = useState(false);
  const [sel, setSel] = useState(0);
  useEffect(() => setMounted(true), []);

  const all = useMemo(
    () => (tour.dates || []).filter((d) => d.status === "ACTIVE").sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [tour.dates],
  );
  const dates = useMemo(
    () => (mounted ? all.filter((d) => new Date(d.startDate).getTime() > Date.now()) : all),
    [all, mounted],
  );
  const d = dates[Math.min(sel, Math.max(0, dates.length - 1))];
  const currencies = [tour.primaryCurrency || "IRR", ...(tour.secondaryCurrency ? [tour.secondaryCurrency] : [])];
  const disc = (c: string) => Number(tour.discounts?.[c]) || 0;

  return (
    <div className="rounded-lg border border-border bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-bg-sec flex items-center gap-2">
        <Calendar className="w-4 h-4 text-tour" />
        <h3 className="text-sm font-extrabold text-text-strong">تاریخ‌ها و قیمت</h3>
      </div>
      {dates.length === 0 ? (
        <div className="p-4 text-xs text-text-muted">تاریخ فعالی نیست — برای استعلام تماس بگیرید.</div>
      ) : (
        <>
          <div className="p-3 flex flex-wrap gap-2 border-b border-border/60">
            {dates.slice(0, 6).map((x, i) => (
              <button key={x.id} onClick={() => setSel(i)}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition ${i === sel ? "bg-tour text-white" : "bg-bg-sec text-text hover:bg-tour/10"}`}>
                {faDigits(formatJalaliDate(new Date(x.startDate)))}
              </button>
            ))}
          </div>
          <div className="p-4 space-y-3">
            {currencies.map((c) => (
              <div key={c}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-text-muted">{CUR[c] || c}</span>
                  {disc(c) > 0 && <span className="inline-flex items-center gap-1 text-[10px] font-bold text-danger"><BadgePercent className="w-3 h-3" />٪{faDigits(disc(c))} تخفیف</span>}
                </div>
                <div className="rounded-md border border-border divide-y divide-border/60">
                  {RATE_KEYS.map((k) => (
                    <div key={k} className="flex items-center justify-between px-3 py-1.5 text-xs">
                      <span className="text-text-muted">{LABEL[k]}</span>
                      <span className="font-bold tabular-nums text-text-strong">{faDigits(finalRate(d, c, k, disc(c)).toLocaleString("en-US"))}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {d && <div className="flex items-center gap-1 text-[11px] text-text-muted"><Users className="w-3 h-3" />ظرفیت باقی‌مانده: {faDigits(d.remainingCapacity)} نفر</div>}
          </div>
        </>
      )}
      <div className="p-4 pt-0 space-y-2">
        <Link href={`/contact-us?tour=${encodeURIComponent(tour.slug)}`} className="block w-full text-center py-3 rounded-lg bg-tour hover:bg-tour/90 text-white text-sm font-black shadow-md transition">درخواست رزرو تور</Link>
        <Link href="/tours" className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-lg border border-border text-xs font-bold text-text-muted hover:border-tour hover:text-tour transition"><Home className="w-3.5 h-3.5" />مشاهده همه تورها</Link>
      </div>
    </div>
  );
}
"""

# ═══════════ F08: آمار ═══════════
WRITES["apps/web/src/lib/api/stats.ts"] = r"""import { buildApiUrl } from "./config";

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
"""

# ═══════════ F09: دیباگ فقط dev ═══════════
WRITES["apps/web/src/app/test-backend/page.tsx"] = r"""import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "debug", robots: { index: false, follow: false } };

export default function TestBackendPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
  return (
    <div className="ns-container py-10 text-sm" dir="ltr">
      <h1 className="text-lg font-bold mb-4">Backend debug (dev only)</h1>
      <p><strong>NEXT_PUBLIC_API_URL:</strong> {apiUrl}</p>
    </div>
  );
}
"""

# ═══════════ F10: SEO ═══════════
WRITES["apps/web/src/app/robots.ts"] = r"""import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/account/", "/test-backend", "/search", "/hotels/search"] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
"""

WRITES["apps/web/src/app/sitemap.ts"] = r"""import type { MetadataRoute } from "next";
import { getTours } from "@/lib/api/tours";
import { getWpHotels } from "@/lib/api/hotels-wp";
import { getWpDestinations } from "@/lib/api/destinations-wp";

export const revalidate = 3600;
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statics = ["", "/tours", "/hotels", "/destinations", "/visas", "/flights", "/ai-trip", "/about-us", "/contact-us", "/terms", "/privacy"];
  const out: MetadataRoute.Sitemap = statics.map((p) => ({
    url: `${SITE}${p}`, lastModified: new Date(), changeFrequency: "daily", priority: p === "" ? 1 : 0.7,
  }));
  const safe = async <T,>(fn: () => Promise<T[]>): Promise<T[]> => { try { return await fn(); } catch { return []; } };
  const [tours, hotels, destinations] = await Promise.all([
    safe(() => getTours({ limit: 100 })),
    safe(() => getWpHotels()),
    safe(() => getWpDestinations()),
  ]);
  for (const t of tours) out.push({ url: `${SITE}/tours/${t.slug}`, changeFrequency: "daily", priority: 0.8 });
  for (const h of hotels) out.push({ url: `${SITE}/hotels/${h.slug}`, changeFrequency: "weekly", priority: 0.6 });
  for (const d of destinations) out.push({ url: `${SITE}/destinations/${d.slug}`, changeFrequency: "weekly", priority: 0.6 });
  return out;
}
"""

WRITES["apps/web/src/app/icon.svg"] = r"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0e5563"/>
  <path d="M14 42 L32 16 L50 42 Z" fill="#ffffff" opacity=".92"/>
  <circle cx="32" cy="46" r="4" fill="#f4b740"/>
</svg>
"""

WRITES["apps/web/public/images/placeholder.svg"] = r"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
  <rect width="800" height="600" fill="#eef2f4"/>
  <path d="M240 400 L360 250 L440 340 L520 240 L600 400 Z" fill="#cbd8dd"/>
  <circle cx="300" cy="210" r="34" fill="#cbd8dd"/>
</svg>
"""

# ═══════════ F11: حذف tick یک‌ثانیه‌ای ═══════════
PATCHES += [
 ("apps/web/src/components/tours/explorer/ToursExplorer.tsx",
  '  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);\n', '', True),
 ("apps/web/src/components/tours/explorer/ToursExplorer.tsx",
  'const [now, setNow] = useState(() => Date.now());', 'const [now] = useState(() => Date.now());', True),
]

# ═══════════ F12: CTA تکراری ═══════════
PATCHES += [
 ("apps/web/src/app/tours/[slug]/page.tsx",
  """            <TourBookingPanel tour={tour} />

            <Link
              href="/contact-us"
              className="block w-full text-center py-3 rounded-lg bg-tour hover:bg-tour/90 text-white text-sm font-black shadow-md transition"
            >
              درخواست رزرو تور
            </Link>
            <Link
              href="/tours"
              className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-lg border border-border text-xs font-bold text-text-muted hover:border-tour hover:text-tour transition"
            >
              <Home className="w-3.5 h-3.5" /> مشاهده همه تورها
            </Link>
""",
  "            <TourBookingPanel tour={tour} />\n", True),
 ("apps/web/src/app/tours/[slug]/page.tsx",
  '  Clock, Plane, MapPin, Check, X, Home, ChevronLeft,', '  Clock, Plane, MapPin, Check, X, ChevronLeft,', False),
]

# ═══════════ F13: canonical + JSON-LD تور ═══════════
PATCHES += [
 ("apps/web/src/app/tours/[slug]/page.tsx",
  'interface Props { params: Promise<{ slug: string }> }',
  'interface Props { params: Promise<{ slug: string }> }\n\nconst SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";', True),
 ("apps/web/src/app/tours/[slug]/page.tsx",
  '  splitTourServices,\n} from "@/lib/api/tours";', '  splitTourServices,\n  minTourPrice,\n} from "@/lib/api/tours";', True),
 ("apps/web/src/app/tours/[slug]/page.tsx",
  """  return {
    title: `${tour.title} | سفر بعدی ایرانیان`,
    description: tour.description?.slice(0, 160) || "",
""",
  """  return {
    title: `${tour.title} | سفر بعدی ایرانیان`,
    description: tour.description?.slice(0, 160) || "",
    alternates: { canonical: `${SITE_URL}/tours/${tour.slug}` },
""", True),
 ("apps/web/src/app/tours/[slug]/page.tsx",
  """  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}""",
  """  const price = minTourPrice(tour);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristTrip",
        name: tour.title,
        description: tour.description?.slice(0, 300) || undefined,
        image: images.slice(0, 5),
        touristType: tour.category?.name || undefined,
        offers: price > 0 ? {
          "@type": "Offer", price, priceCurrency: tour.primaryCurrency || "IRR",
          availability: "https://schema.org/InStock", url: `${SITE_URL}/tours/${tour.slug}`,
        } : undefined,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "خانه", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "تورها", item: `${SITE_URL}/tours` },
          { "@type": "ListItem", position: 3, name: tour.title, item: `${SITE_URL}/tours/${tour.slug}` },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\\\u003c") }} />
      {/* Hero */}""", True),
]

# ═══════════ F14: تایپ‌های تور ═══════════
PATCHES += [
 ("apps/web/src/types/tour.ts",
  "export interface ApiToursResponse {",
  """export interface ApiRatePrice {
  id?: string;
  currency: string;
  doublePrice?: number;
  singlePrice?: number;
  extraBedPrice?: number;
  childNoBedPrice?: number;
  infantPrice?: number;
}

export interface ApiTourVehicle {
  id: string;
  name: string;
  slug?: string;
  kind?: string;
  operator?: string | null;
  stars?: number | null;
  capacity?: number | null;
  featuredImage?: string | null;
}

export interface ApiTourSegment {
  id: string;
  kind: string;
  priority?: number;
  label?: string | null;
  nights: number;
  originText?: string | null;
  destinationText?: string | null;
  roundTrip?: boolean;
  prices?: ApiRatePrice[];
}

export interface ApiTourPlace {
  id: string;
  index: number;
  nights: number;
  label?: string | null;
  destination?: ApiTourDestination | null;
}

export interface ApiTourHotelPackage {
  id: string;
  priority?: number;
  label?: string | null;
  prices?: ApiRatePrice[];
}

export interface ApiToursResponse {""", True),
 ("apps/web/src/types/tour.ts",
  "  fixedPrimaryRates?: Record<string, number> | null;\n}",
  """  fixedPrimaryRates?: Record<string, number> | null;
  tourKind?: "SINGLE" | "COMBINED" | "CRUISE" | "TRAIN" | string | null;
  vehicle?: ApiTourVehicle | null;
  vehicleNights?: number | null;
  cruiseSegments?: ApiTourSegment[];
  places?: ApiTourPlace[];
  hotelPackages?: ApiTourHotelPackage[];
}""", True),
]

# ═══════════ F15: RateTable ═══════════
PATCHES += [
 ("apps/web/src/components/tours/TourKindSections.tsx",
  'import type { ApiTour, ApiRatePrice } from "@/types/tour";',
  'import type { ApiTour, ApiRatePrice } from "@/types/tour";\nimport { applyDiscount } from "@/lib/pricing/tour-rates";', True),
 ("apps/web/src/components/tours/TourKindSections.tsx",
  'return Math.round(v * (1 - disc(c) / 100)); };', 'return applyDiscount(v, disc(c)); };', True),
]

# ═══════════ F16: هتل‌ها موازی ═══════════
PATCHES += [
 ("apps/web/src/lib/api/hotels-wp.ts",
  """async function fetchAllWpHotelPosts(): Promise<WpHotelPost[]> {
  const all: WpHotelPost[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await wpFetchSafe<WpHotelPost[]>(
      `/wp/v2/hotel?per_page=100&page=${page}&_embed=1`,
      { next: { revalidate: 300 } },
    );
    if (!batch) break;
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}""",
  """async function fetchWpHotelPage(page: number): Promise<WpHotelPost[] | null> {
  return wpFetchSafe<WpHotelPost[]>(`/wp/v2/hotel?per_page=100&page=${page}&_embed=1`, {
    next: { revalidate: 300, tags: ["hotels"] },
  });
}

/** صفحه‌ی اول ترتیبی، بقیه موازی */
async function fetchAllWpHotelPosts(): Promise<WpHotelPost[]> {
  const maxPages = Math.max(1, Number(process.env.WP_HOTELS_MAX_PAGES || 10));
  const first = await fetchWpHotelPage(1);
  if (!first) return [];
  const all: WpHotelPost[] = [...first];
  if (first.length < 100) return all;
  const rest = await Promise.all(
    Array.from({ length: maxPages - 1 }, (_, i) => fetchWpHotelPage(i + 2)),
  );
  for (const batch of rest) {
    if (!batch || batch.length === 0) break;
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}""", True),
 ("apps/web/src/lib/api/hotels-wp.ts",
  "  const usdRate = Number(process.env.USD_TO_TOMAN || 0);",
  """  const usdRate = Number(process.env.USD_TO_TOMAN || 0);
  if (!usdRate && ns.price_usd) {
    console.warn("[hotels-wp] USD_TO_TOMAN تنظیم نشده — قیمت تومان صفر نمایش داده می‌شود.");
  }""", True),
]

# ═══════════ F17: CSRF روی routeهای نوشتنی ═══════════
PATCHES += [
 ("apps/web/src/app/api/contact/route.ts",
  'import { RateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";',
  'import { RateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";\nimport { assertSameOrigin } from "@/lib/security/origin-guard";', True),
 ("apps/web/src/app/api/contact/route.ts",
  "export async function POST(req: Request) {\n  const ip = getClientIp(req);",
  "export async function POST(req: Request) {\n  const csrf = assertSameOrigin(req);\n  if (csrf) return csrf;\n\n  const ip = getClientIp(req);", True),
 ("apps/web/src/app/api/account/[...path]/route.ts",
  'import { SESSION_COOKIE } from "@/lib/api/auth-config";',
  'import { SESSION_COOKIE } from "@/lib/api/auth-config";\nimport { assertSameOrigin } from "@/lib/security/origin-guard";', True),
 ("apps/web/src/app/api/account/[...path]/route.ts",
  "async function proxy(req: NextRequest, method: string, ctx: Ctx) {\n  const store = await cookies();",
  "async function proxy(req: NextRequest, method: string, ctx: Ctx) {\n  if (method !== \"GET\") {\n    const csrf = assertSameOrigin(req);\n    if (csrf) return csrf;\n  }\n  const store = await cookies();", True),
 ("apps/web/src/app/account/layout.tsx",
  'export const metadata: Metadata = { title: "پنل کاربری | سفر بعدی" };',
  'export const metadata: Metadata = { title: "پنل کاربری | سفر بعدی", robots: { index: false, follow: false } };', True),
]
for _p in ["apps/web/src/app/api/ai-trip/generate/route.ts", "apps/web/src/app/api/assistant/chat/route.ts"]:
    PATCHES += [
      (_p, '} from "@/lib/rate-limit";', '} from "@/lib/rate-limit";\nimport { assertSameOrigin } from "@/lib/security/origin-guard";', True),
      (_p, "    const check = limiter.check(key);\n    if (!check.success) return rateLimitResponse(check);",
           "    const csrf = assertSameOrigin(req);\n    if (csrf) return csrf;\n\n    const check = await limiter.check(key);\n    if (!check.success) return rateLimitResponse(check);", True),
    ]

# ═══════════ F19: next.config ═══════════
PATCHES += [
 ("apps/web/next.config.ts", "const isProd = process.env.NODE_ENV === 'production';",
  "const isProd = process.env.NODE_ENV === 'production';\nconst ALLOW_TS_ERRORS = process.env.NS_ALLOW_TS_ERRORS === '1';", True),
 ("apps/web/next.config.ts", "  typescript: { ignoreBuildErrors: true },\n  eslint: { ignoreDuringBuilds: true },",
  "  typescript: { ignoreBuildErrors: ALLOW_TS_ERRORS },\n  eslint: { ignoreDuringBuilds: ALLOW_TS_ERRORS },", True),
 ("apps/web/next.config.ts", "      \"script-src 'self' 'unsafe-inline' 'unsafe-eval' https:\",",
  "      \"script-src 'self' 'unsafe-inline'\",", True),
 ("apps/web/next.config.ts", "          { key: 'X-XSS-Protection', value: '1; mode=block' },\n", "", True),
 ("apps/web/next.config.ts", "  async rewrites() {",
  """  async redirects() {
    return [
      { source: '/travel-guides', destination: '/destinations', permanent: false },
      { source: '/travel-guides/:slug*', destination: '/destinations', permanent: false },
      { source: '/travel-news', destination: '/destinations', permanent: false },
      { source: '/travel-news/:slug*', destination: '/destinations', permanent: false },
      { source: '/tourism', destination: '/tours', permanent: false },
      { source: '/tourism/:slug*', destination: '/tours', permanent: false },
      { source: '/hotels/online/:path*', destination: '/hotels', permanent: false },
      { source: '/blog', destination: '/destinations', permanent: false },
    ];
  },

  async rewrites() {""", True),
 ("apps/web/src/app/page.tsx",
  """      {
        url: `${SITE_URL}/images/og-cover.jpg`,
        width: 1200,
        height: 630,
        alt: "سفر بعدی ایرانیان",
      },""",
  """      {
        url: `${SITE_URL}/images/hero/Hotels.png`,
        alt: "سفر بعدی ایرانیان",
      },""", False),
]

# ═══════════ F18: regexهای عمومی ═══════════
REGEXES += [
 (r"apps/web/src/app/api/(ai-trip/generate|ai-trip/plan/\[id\]|assistant/chat)/route\.ts",
  r'\n\s*const setCookie = res\.headers\.get\("set-cookie"\);\s*\n\s*if \(setCookie\) out\.headers\.set\("set-cookie", setCookie\);\n',
  '\n    // ست‌کوکیِ وردپرس هرگز به مرورگر پاس داده نمی‌شود\n', False),
 (r"apps/web/src/app/api/(auth/send-otp|auth/verify-otp|contact)/route\.ts",
  r'(?<!await )\b(perIpLimiter|perPhoneLimiter|limiter)\.check\(', r'await \1.check(', True),
 (r"apps/web/src/lib/api/hotels\.ts", r'/hotels/online/\$\{encodeURIComponent\(i\.online\.property_id\)\}\?', '/hotels/search?', False),
 (r"apps/web/src/lib/api/hotels\.ts", r'/hotels/hotel-\$\{hotel\.id\}', '/hotels', False),
 (r"apps/web/src/lib/api/wordpress\.ts", r'/tourism/\$\{slug\}', '/destinations', False),
 (r"apps/web/src/app/search/page\.tsx", r'<img src=\{(hotel|dest|tour)\.image\} alt=\{\1\.title\} className="w-full h-full object-cover" />',
  r'<Image src={\1.image} alt={\1.title} width={480} height={320} sizes="(max-width: 768px) 100vw, 33vw" className="w-full h-full object-cover" />', True),
 (r"apps/web/src/app/search/page\.tsx", r'import Link from "next/link";', 'import Link from "next/link";\nimport Image from "next/image";', True),
 (r"apps/web/src/app/hotels/page\.tsx", r'"@type": "Hotel",\n(\s*)position: index \+ 1,', '"@type": "ListItem",\n\\1position: index + 1,\n\\1item: {\n\\1  "@type": "Hotel",', False),
 (r"apps/web/src/app/hotels/page\.tsx", r': undefined,\n(\s*)\}\)\),', ': undefined,\n\\1  },\n\\1})),', False),
 (r"apps/web/src/app/hotels/\[country\]/page\.tsx", r'"@type": "Hotel",\n(\s*)position: index \+ 1,', '"@type": "ListItem",\n\\1position: index + 1,\n\\1item: {\n\\1  "@type": "Hotel",', False),
 (r"apps/web/src/app/hotels/\[country\]/page\.tsx", r': undefined,\n(\s*)\}\)\),', ': undefined,\n\\1  },\n\\1})),', False),
]

# ═══════════ F20: assetهای غایب ═══════════
ASSET_FIX = {
 "/images/placeholder.jpg": "/images/placeholder.svg",
 "/images/categories/hotel-poster.webp": "/images/categories/video-poster.webp",
 "/images/categories/destination-poster.webp": "/images/categories/video-poster.webp",
 "/images/hero/Travel-Guide.png": "/images/hero/Tours.png",
 "/images/hero/Travel-Destinations.png": "/images/hero/Destinations.png",
 "/images/hero/Hotel.png": "/images/hero/Hotels.png",
 "/images/hero/Restaurant.png": "/images/hero/Restaurants.png",
 "/images/hero/destination-1.jpg": "/images/hero/Destinations.png",
 ', "/videos/hotel-intro.mp4"': '',
 ', "/videos/destination-intro.mp4"': '',
}

ENV_ADD = """
# ── Phase 1 hardening ──
USD_TO_TOMAN=0
TRUST_PROXY_HOPS=1
WP_ALLOW_MOCK=0
WP_HOTELS_MAX_PAGES=10
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
NEXT_PUBLIC_SEARCH_URL=http://localhost:3003/api/v1
# NS_ALLOW_TS_ERRORS=1   # فقط موقتاً تا type-check پاک شود
"""

TURBO = {
 "$schema": "https://turbo.build/schema.json",
 "globalEnv": ["NODE_ENV", "NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_API_URL", "WP_API_URL", "NEXT_PUBLIC_WP_API_URL"],
 "tasks": {
   "build": {"dependsOn": ["^build"], "outputs": ["dist/**", ".next/**", "!.next/cache/**"]},
   "lint": {}, "type-check": {"dependsOn": ["^build"]},
   "dev": {"cache": False, "persistent": True},
 },
}

CI = """name: NextSafar CI

on:
  push: { branches: [main, master] }
  pull_request: { branches: [main, master] }

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  web:
    name: 🌐 Web (build + report)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      - run: pnpm install --no-frozen-lockfile
      - name: Type check (report)
        run: pnpm --filter nextsafar-frontend type-check
        continue-on-error: true
      - name: Lint (report)
        run: pnpm --filter nextsafar-frontend lint
        continue-on-error: true
      - name: Build web
        env:
          NEXT_PUBLIC_SITE_URL: https://nextsafar.com
          NEXT_PUBLIC_API_URL: http://localhost:3000/api/v1
          WP_API_URL: http://localhost:8080/wp-json
          NS_ALLOW_TS_ERRORS: '1'
        run: pnpm --filter nextsafar-frontend build

  api:
    name: 🔨 API
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env: { POSTGRES_USER: nextsafar, POSTGRES_PASSWORD: password, POSTGRES_DB: nextsafar_core }
        ports: ['5432:5432']
        options: >-
          --health-cmd pg_isready --health-interval 10s --health-timeout 5s --health-retries 5
      redis:
        image: redis:7-alpine
        ports: ['6379:6379']
        options: >-
          --health-cmd "redis-cli ping" --health-interval 10s --health-timeout 5s --health-retries 5
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      - run: pnpm install --no-frozen-lockfile
      - run: cd packages/db && pnpm exec prisma generate
      - run: cd packages/db && pnpm exec prisma migrate deploy
        env: { DATABASE_URL: 'postgresql://nextsafar:password@localhost:5432/nextsafar_core' }
      - run: cd apps/api && pnpm build
        env:
          DATABASE_URL: 'postgresql://nextsafar:password@localhost:5432/nextsafar_core'
          REDIS_HOST: localhost
          REDIS_PORT: '6379'
          JWT_SECRET: test-secret
"""

def web_files():
    base = ROOT / "apps/web/src"
    out = []
    for ext in ("*.ts", "*.tsx", "*.json"):
        out += [p for p in base.rglob(ext) if "node_modules" not in str(p)]
    return out

def apply_patch(p, old, new, req):
    f = ROOT / p
    if not f.exists(): warn(p + " وجود ندارد"); return
    s = f.read_text(encoding="utf-8")
    if old in s:
        f.write_text(s.replace(old, new), encoding="utf-8"); ok(p)
    elif new and new in s: skip(p + " (قبلاً اعمال شده)")
    elif not new: skip(p + " (قبلاً حذف شده)")
    else: (warn if req else skip)(p + " — الگو پیدا نشد")

def apply_regex(path_rx, rx, rep, req):
    n = 0
    for f in web_files():
        rel = f.relative_to(ROOT).as_posix()
        if not re.fullmatch(path_rx, rel): continue
        s = f.read_text(encoding="utf-8"); s2 = re.sub(rx, rep, s)
        if s2 != s: f.write_text(s2, encoding="utf-8"); ok(rel); n += 1
    if n == 0: (warn if req else skip)("regex: " + path_rx)

def main():
    print("\n── ۱) فایل‌های جدید / بازنویسی ──")
    for p, s in WRITES.items(): write(p, s)
    print("\n── ۲) پچ‌های دقیق ──")
    for p, old, new, req in PATCHES: apply_patch(p, old, new, req)
    print("\n── ۳) پچ‌های الگویی ──")
    for pr, rx, rep, req in REGEXES: apply_regex(pr, rx, rep, req)

    print("\n── ۴) assetهای غایب ──")
    for f in web_files():
        s = f.read_text(encoding="utf-8"); o = s
        for a, b in ASSET_FIX.items(): s = s.replace(a, b)
        if s != o: f.write_text(s, encoding="utf-8"); ok(f.relative_to(ROOT).as_posix())

    print("\n── ۵) env / turbo / scripts / CI ──")
    envp = ROOT / "apps/web/.env.example"
    cur = envp.read_text(encoding="utf-8") if envp.exists() else ""
    add = "\n".join(l for l in ENV_ADD.strip().split("\n") if l.startswith("#") or l.split("=")[0] not in cur)
    if add.strip(): envp.write_text(cur.rstrip() + "\n\n" + add + "\n", encoding="utf-8"); ok(".env.example")
    else: skip(".env.example")
    write("turbo.json", json.dumps(TURBO, indent=2) + "\n")
    pkgp = ROOT / "package.json"; pkg = json.loads(pkgp.read_text(encoding="utf-8"))
    pkg["scripts"] = {**pkg.get("scripts", {}), "dev": "turbo run dev", "build": "turbo run build",
                      "lint": "turbo run lint", "type-check": "turbo run type-check"}
    pkgp.write_text(json.dumps(pkg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"); ok("package.json (scripts)")
    write(".github/workflows/ci-cd.yml", CI)

    print("\n── ۶) type-check ──")
    tsc_ok = None
    if (ROOT / "apps/web/node_modules").is_dir():
        r = subprocess.run(["pnpm", "--filter", "nextsafar-frontend", "type-check"], cwd=ROOT,
                           capture_output=True, text=True)
        (ROOT / "tools").mkdir(exist_ok=True)
        (ROOT / "tools/type-check.log").write_text(r.stdout + r.stderr, encoding="utf-8")
        tsc_ok = (r.returncode == 0)
        print("  ✅ type-check پاک است" if tsc_ok else "  ⚠️  خطای تایپ باقی است → tools/type-check.log")
    else:
        print("  ⏭️  node_modules نیست؛ بعد از pnpm install اجرا کن: pnpm --filter nextsafar-frontend type-check")
    if tsc_ok is False or tsc_ok is None:
        lp = ROOT / "apps/web/.env.local"
        txt = lp.read_text(encoding="utf-8") if lp.exists() else ""
        if "NS_ALLOW_TS_ERRORS" not in txt:
            lp.write_text(txt.rstrip() + "\n# موقت تا رفع خطاهای تایپ\nNS_ALLOW_TS_ERRORS=1\n", encoding="utf-8")
            ok("apps/web/.env.local (NS_ALLOW_TS_ERRORS=1 موقت)")

    n_ok = sum(1 for k, _ in REPORT if k == "OK"); n_w = sum(1 for k, _ in REPORT if k == "WARN")
    print(f"\n══════ خلاصه: {n_ok} تغییر، {n_w} هشدار ══════")
    for k, m in REPORT:
        if k == "WARN": print("  ⚠️ ", m)
    print("\nمرحله‌ی بعد: pnpm install && pnpm --filter nextsafar-frontend build")

main()
