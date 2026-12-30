import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  RateLimiter,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security/origin-guard";

const CORE = process.env.CORE_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

/* ═══ Rate Limiter ═══
 *   ۱۰ generate در ساعت per user (LLM cost protection)
 *   اگر session cookie نباشد، IP استفاده می‌شود */
const limiter = new RateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  name: "ai-trip-generate",
});

/* ═══ اعتبارسنجی ورودی ═══ */
function validateInput(body: unknown): { ok: true; data: unknown } | { ok: false; message: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, message: "داده نامعتبر" };
  }
  const b = body as Record<string, unknown>;
  if (typeof b.destination !== "string" || b.destination.trim().length === 0) {
    return { ok: false, message: "مقصد الزامی است" };
  }
  if (b.destination.length > 100) {
    return { ok: false, message: "مقصد بیش از حد طولانی است" };
  }
  if (typeof b.days !== "number" || b.days < 1 || b.days > 30) {
    return { ok: false, message: "تعداد روزها باید بین ۱ تا ۳۰ باشد" };
  }
  return { ok: true, data: body };
}

/* پروکسی ساخت برنامه — با rate limit و validation (رفع #12) */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const validation = validateInput(body);
    if (!validation.ok) {
      return NextResponse.json(
        { success: false, message: validation.message },
        { status: 400 },
      );
    }

    // ✅ Rate limit — کلید: session cookie یا IP
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("ns_session")?.value;
    const key = sessionCookie ? `user:${sessionCookie.slice(0, 16)}` : `ip:${getClientIp(req)}`;

    const csrf = assertSameOrigin(req);
    if (csrf) return csrf;

    const check = await limiter.check(key);
    if (!check.success) return rateLimitResponse(check);

    const res = await fetch(`${CORE}/ai/trip/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: req.headers.get("cookie") || "",
      },
      body: JSON.stringify(validation.data),
      cache: "no-store",
      signal: AbortSignal.timeout(60000), // LLM می‌تواند طولانی باشد
    });

    const text = await res.text();
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(text);
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "سرور پاسخ نامعتبر داد. لطفاً چند دقیقه بعد دوباره تلاش کنید.",
        },
        { status: 502 },
      );
    }

    const out = NextResponse.json(data, {
      status: res.status,
      headers: {
        "X-RateLimit-Limit": String(check.limit),
        "X-RateLimit-Remaining": String(check.remaining),
        "X-RateLimit-Reset": String(check.reset),
      },
    });
    const setCookies = (res.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.() ?? [];
    for (const c of setCookies) out.headers.append("Set-Cookie", c);

    return out;
  } catch (e) {
    if ((e as Error).name === "TimeoutError") {
      return NextResponse.json(
        { success: false, message: "سرور زمان پاسخ بیش از حد طول کشید. دوباره تلاش کنید." },
        { status: 504 },
      );
    }
    return NextResponse.json(
      { success: false, message: "خطا در ارتباط با سرور. اتصال اینترنت خود را بررسی کنید." },
      { status: 500 },
    );
  }
}