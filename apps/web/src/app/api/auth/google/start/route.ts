import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { coreApiUrl } from "@/lib/api/core-client";
import { CORE_AUTH_BASE } from "@/lib/api/auth-config";


/* مبدأ واقعی مرورگر — هماهنگ با callback */
function resolveOrigin(req: NextRequest): string {
  const fwdHost = req.headers.get("x-forwarded-host");
  const fwdProto = req.headers.get("x-forwarded-proto") || "https";
  return fwdHost ? `${fwdProto}://${fwdHost}` : req.nextUrl.origin;
}

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";

export async function GET(req: NextRequest) {
  const frontendUrl =
    resolveOrigin(req);

  /* ✅ کانفیگ گوگل از بک‌اند Node (قابل مدیریت از ادمین) */
  let clientId = process.env.GOOGLE_CLIENT_ID || "";
  try {
    const cfgRes = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/public-config`), { signal: AbortSignal.timeout(5000) });
    const cfg = await cfgRes.json();
    if (cfg?.ok && cfg.google?.enabled && cfg.google?.client_id) clientId = cfg.google.client_id;
    else if (cfg?.ok && !cfg.google?.enabled) {
      return NextResponse.redirect(`${frontendUrl}/account?auth_error=google_disabled`);
    }
  } catch { /* fallback به env */ }

  if (!clientId) {
    return NextResponse.json(
      { ok: false, error: "google_not_configured" },
      { status: 500 }
    );
  }

  // ✅ استفاده از crypto.randomUUID به جای Math.random
  const state = crypto.randomUUID();

  const nextParam = req.nextUrl.searchParams.get("next");
  const popupNonce = req.nextUrl.searchParams.get("popup");
  const referer = req.headers.get("referer");
  const returnUrl = nextParam || referer || `${frontendUrl}/`;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${frontendUrl}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
  });

  const cookieStore = await cookies();

  /* ست کوکی‌های state روی cookieStore */
  cookieStore.set("google_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60, // 10 دقیقه
  });

  cookieStore.set("google_oauth_return", returnUrl, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60,
  });

  /* ✅ حالت پنجره‌ای (popup): nonce در کوکی httpOnly ذخیره می‌شود */
  cookieStore.set("google_oauth_popup", popupNonce || "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: popupNonce ? 10 * 60 : 0,
  });

  return NextResponse.redirect(`${GOOGLE_AUTH_URL}?${params.toString()}`);
}