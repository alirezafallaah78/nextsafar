import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { coreApiUrl } from "@/lib/api/core-client";
import { CORE_AUTH_BASE, SESSION_COOKIE } from "@/lib/api/auth-config";

/* ═══ بررسی Origin — reject origin غایب برای mutations ═══
 * درخواست‌های cross-site معمولاً origin می‌فرستند.
 * origin غایب در requests برنامه‌ای/ابزاری مشکوک است.
 * استثنا: dev environment برای ابزارهایی مثل Postman */
function isValidOrigin(origin: string | null, expected: string): boolean {
  if (!origin) {
    // در dev اجازه بده، در prod reject کن
    return process.env.NODE_ENV === "development";
  }
  try {
    return new URL(origin).hostname === new URL(expected).hostname;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const expectedOrigin = process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";
    const origin = req.headers.get("origin");

    // ✅ FIX #23: CSRF قوی — reject origin غایب در production
    if (!isValidOrigin(origin, expectedOrigin)) {
      console.warn("[logout] Invalid or missing origin:", origin);
      return NextResponse.json(
        { ok: false, error: "invalid_origin" },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;

    if (token) {
      try {
        await fetch(coreApiUrl(`${CORE_AUTH_BASE}/logout`), {
          method: "POST",
          headers: {
            "x-ns-session": token,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(5000),
        });
      } catch (e) {
        console.error("[logout] Backend logout failed:", e);
      }
    }

    // حذف کوکی
    cookieStore.delete({
      name: SESSION_COOKIE,
      path: "/",
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[logout]", e);
    return NextResponse.json(
      { ok: false, error: "server_error" },
      { status: 500 }
    );
  }
}