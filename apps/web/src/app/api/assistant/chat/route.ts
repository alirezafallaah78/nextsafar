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
 *   ۳۰ پیام در ساعت per user — بیشتر از generate چون chat تعاملی است */
const limiter = new RateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  name: "assistant-chat",
});

/* ═══ اعتبارسنجی payload ═══ */
function validatePayload(body: unknown): { ok: true; data: unknown } | { ok: false; message: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, message: "داده نامعتبر" };
  }
  const b = body as Record<string, unknown>;
  if (typeof b.message !== "string" || b.message.trim().length === 0) {
    return { ok: false, message: "پیام الزامی است" };
  }
  if (b.message.length > 2000) {
    return { ok: false, message: "پیام بیش از حد طولانی است" };
  }
  return { ok: true, data: body };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const validation = validatePayload(body);
    if (!validation.ok) {
      return NextResponse.json({ ok: false, message: validation.message }, { status: 400 });
    }

    // ✅ Rate limit
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("ns_session")?.value;
    const key = sessionCookie ? `user:${sessionCookie.slice(0, 16)}` : `ip:${getClientIp(req)}`;

    const csrf = assertSameOrigin(req);
    if (csrf) return csrf;

    const check = await limiter.check(key);
    if (!check.success) return rateLimitResponse(check);

    const res = await fetch(`${CORE}/ai/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: req.headers.get("cookie") || "",
      },
      body: JSON.stringify(validation.data),
      cache: "no-store",
      signal: AbortSignal.timeout(50000),
    });

    const data = await res.json().catch(() => null);
    if (!data) {
      return NextResponse.json(
        { ok: false, message: "سرور پاسخ نامعتبر داد" },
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
    // کوکی session مهمان Core به مرورگر پاس داده می‌شود
    const setCookies = (res.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.() ?? [];
    for (const c of setCookies) out.headers.append("Set-Cookie", c);

    return out;
  } catch (e) {
    if ((e as Error).name === "TimeoutError") {
      return NextResponse.json(
        { ok: false, message: "زمان پاسخ سرور طولانی شد. دوباره تلاش کنید." },
        { status: 504 },
      );
    }
    return NextResponse.json(
      { ok: false, message: "خطا در ارتباط با سرور" },
      { status: 500 },
    );
  }
}