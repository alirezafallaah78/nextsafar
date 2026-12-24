import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { coreApiUrl } from "@/lib/api/core-client";
import { CORE_AUTH_BASE, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/api/auth-config";
import { assertSameOrigin } from "@/lib/security/origin-guard";
import {
  RateLimiter,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

/* ═══ Rate Limiters ═══
 *   - ۵ تلاش در دقیقه per phone (OTP 6 رقمی = ۱M ترکیب → ۵/دقیقه امن است)
 *   - ۲۰ تلاش در ساعت per IP
 *   این limit ها با rate limit send-otp جمع می‌شوند، نه تداخل */
const perPhoneLimiter = new RateLimiter({
  windowMs: 60 * 1000,
  limit: 5,
  name: "verify-otp-phone",
});
const perIpLimiter = new RateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  name: "verify-otp-ip",
});

const PHONE_RE = /^09\d{9}$/;
const CODE_RE = /^\d{6}$/;

export async function POST(req: Request) {
  try {
    const csrf = assertSameOrigin(req);
    if (csrf) return csrf;
    const body = await req.json().catch(() => null);
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";

    // ✅ اعتبارسنجی ورودی
    if (!PHONE_RE.test(phone)) {
      return NextResponse.json(
        { ok: false, error: "invalid_phone" },
        { status: 400 },
      );
    }
    if (!CODE_RE.test(code)) {
      return NextResponse.json(
        { ok: false, error: "invalid_code" },
        { status: 400 },
      );
    }

    // ✅ Rate limit per IP
    const ip = getClientIp(req);
    const ipCheck = await perIpLimiter.check(`ip:${ip}`);
    if (!ipCheck.success) return rateLimitResponse(ipCheck);

    // ✅ Rate limit per phone
    const phoneCheck = await perPhoneLimiter.check(`phone:${phone}`);
    if (!phoneCheck.success) return rateLimitResponse(phoneCheck);

    const res = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/verify-otp`), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify({ phone, code }),
      signal: AbortSignal.timeout(12000),
    });

    const data = await res.json().catch(() => ({ ok: false, error: "invalid_response" }));

    if (!data?.ok || !data.session_token) {
      return NextResponse.json(data, {
        status: res.status,
        headers: {
          "X-RateLimit-Remaining": String(phoneCheck.remaining),
        },
      });
    }

    // ✅ ست کوکی روی response (الگوی استاندارد Next.js)
    const cookieStore = await cookies();
    cookieStore.set({
      name: SESSION_COOKIE,
      value: data.session_token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });

    // ✅ بعد از login موفق، rate limit phone را reset کن (تا user بعدی مشکلی نداشته باشد)
    perPhoneLimiter.reset(`phone:${phone}`);

    return NextResponse.json({ ok: true, user: data.user });
  } catch (e) {
    console.error("[verify-otp]", e);
    return NextResponse.json(
      { ok: false, error: "server_error" },
      { status: 500 },
    );
  }
}