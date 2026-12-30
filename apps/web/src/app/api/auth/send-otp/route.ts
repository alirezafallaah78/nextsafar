import { NextResponse } from "next/server";
import { coreApiUrl } from "@/lib/api/core-client";
import { CORE_AUTH_BASE } from "@/lib/api/auth-config";
import { assertSameOrigin } from "@/lib/security/origin-guard";
import {
  RateLimiter,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

/* ═══ Rate Limiters (in-memory، auto-cleanup) ═══
 *   - ۳ درخواست در دقیقه per phone (جلوگیری از SMS bombing)
 *   - ۱۰ درخواست در ساعت per IP (جلوگیری از abuse از چند شماره) */
const perPhoneLimiter = new RateLimiter({
  windowMs: 60 * 1000,
  limit: 3,
  name: "send-otp-phone",
});
const perIpLimiter = new RateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  name: "send-otp-ip",
});

/* ═══ اعتبارسنجی شماره تلفن ایران ═══
 *   فرمت: 09xxxxxxxxx (11 رقم) */
const PHONE_RE = /^09\d{9}$/;

export async function POST(req: Request) {
  try {
    const csrf = assertSameOrigin(req);
    if (csrf) return csrf;
    const body = await req.json().catch(() => null);
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";

    // ✅ FIX #11: اعتبارسنجی قبل از هر کاری
    if (!PHONE_RE.test(phone)) {
      return NextResponse.json(
        { ok: false, error: "invalid_phone", message: "شماره تلفن نامعتبر است" },
        { status: 400 },
      );
    }

    // ✅ FIX #11: rate limit per IP (ابتدا، قبل از WP)
    const ip = getClientIp(req);
    const ipCheck = await perIpLimiter.check(`ip:${ip}`);
    if (!ipCheck.success) return rateLimitResponse(ipCheck);

    // ✅ FIX #11: rate limit per phone
    const phoneCheck = await perPhoneLimiter.check(`phone:${phone}`);
    if (!phoneCheck.success) return rateLimitResponse(phoneCheck);

    const res = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/send-otp`), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify({ phone }),
      signal: AbortSignal.timeout(12000),
    });

    const data = await res.json().catch(() => ({ ok: false, error: "invalid_response" }));

    // ✅ اگر OTP ارسال شد، هدرهای rate limit را ضمیمه کن
    if (data?.ok) {
      return NextResponse.json(data, {
        status: res.status,
        headers: {
          "X-RateLimit-Limit": String(phoneCheck.limit),
          "X-RateLimit-Remaining": String(phoneCheck.remaining),
          "X-RateLimit-Reset": String(phoneCheck.reset),
        },
      });
    }
    return NextResponse.json(data, { status: res.status });
  } catch (e) {
    console.error("[send-otp]", e);
    return NextResponse.json(
      { ok: false, error: "server_error", message: "خطای سرور" },
      { status: 500 },
    );
  }
}