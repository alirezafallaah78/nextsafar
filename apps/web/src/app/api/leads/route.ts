import { NextResponse } from "next/server";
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
