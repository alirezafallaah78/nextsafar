import { NextRequest, NextResponse } from "next/server";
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
