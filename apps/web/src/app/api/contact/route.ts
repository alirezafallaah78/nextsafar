import { NextResponse } from "next/server";
import { buildApiUrl } from "@/lib/api/config";
import { RateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security/origin-guard";

const limiter = new RateLimiter({ windowMs: 60 * 60 * 1000, limit: 5, name: "contact" });

export async function POST(req: Request) {
  const csrf = assertSameOrigin(req);
  if (csrf) return csrf;

  const ip = getClientIp(req);
  const check = await limiter.check(`ip:${ip}`);
  if (!check.success) return rateLimitResponse(check);

  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim();
  const message = String(body?.message ?? "").trim();

  if (name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
    return NextResponse.json({ ok: false, message: "اطلاعات فرم نامعتبر است." }, { status: 400 });
  }

  try {
    const res = await fetch(buildApiUrl("nextsafar/v1/contact"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        phone: String(body?.phone ?? ""),
        subject: String(body?.subject ?? ""),
        message,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error("backend");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, message: "ارسال پیام ممکن نشد. لطفاً بعداً تلاش کنید." },
      { status: 502 },
    );
  }
}