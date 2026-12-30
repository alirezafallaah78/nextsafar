import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import { coreApiUrl } from "@/lib/api/core-client";
import { SESSION_COOKIE, SESSION_MAX_AGE, CORE_AUTH_BASE } from "@/lib/api/auth-config";

/* مبدأ واقعی مرورگر */
function resolveOrigin(req: NextRequest): string {
  const fwdHost = req.headers.get("x-forwarded-host");
  const fwdProto = req.headers.get("x-forwarded-proto") || "https";
  return fwdHost ? `${fwdProto}://${fwdHost}` : req.nextUrl.origin;
}

async function googleCreds(): Promise<{ id: string; secret: string }> {
  try {
    const r = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/google/credentials`), {
      headers: { "x-ns-secret": process.env.NS_INTERNAL_SECRET || "" },
      signal: AbortSignal.timeout(8000),
    });
    const d = await r.json().catch(() => null);
    if (d?.ok && d.client_id) {
      if (!d.client_secret) console.error("[google/callback] client_secret EMPTY — SETTINGS_ENCRYPTION_KEY mismatch?");
      return { id: d.client_id, secret: d.client_secret || "" };
    }
    console.error("[google/callback] credentials rejected:", r.status, JSON.stringify(d));
  } catch (e: any) {
    console.error("[google/callback] credentials fetch failed:", e?.message || e);
  }
  return { id: process.env.GOOGLE_CLIENT_ID || "", secret: process.env.GOOGLE_CLIENT_SECRET || "" };
}

/* دیکد payload بدون واکشی certs (www.googleapis.com ممکن است فیلتر باشد) */
function decodeIdTokenPayload(idToken: string): any {
  const parts = String(idToken).split(".");
  if (parts.length < 2) throw new Error("not a JWT");
  const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
}

/* cross-check اختیاری روی هاست در دسترس — هرگز مانع لاگین نمی‌شود */
async function remoteCrossCheck(idToken: string, clientId: string): Promise<void> {
  try {
    const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
      signal: AbortSignal.timeout(4000), cache: "no-store",
    });
    if (!r.ok) { console.warn("[google/callback] tokeninfo HTTP", r.status, "— relying on TLS trust"); return; }
    const d: any = await r.json().catch(() => null);
    if (!d) return;
    if (d.aud && d.aud !== clientId) throw new Error("tokeninfo audience mismatch");
    if (d.iss && !["accounts.google.com", "https://accounts.google.com"].includes(d.iss)) throw new Error("tokeninfo issuer mismatch");
    console.log("[google/callback] tokeninfo cross-check OK");
  } catch (e: any) {
    if (/mismatch/i.test(e?.message || "")) throw e;
    console.warn("[google/callback] tokeninfo unavailable:", e?.message || e, "— relying on TLS trust");
  }
}

function toAbsoluteUrl(returnUrl: string | undefined, base: string): string {
  const fallback = `${base}/`;
  if (!returnUrl) return fallback;
  try {
    const parsed = new URL(returnUrl, base);
    if (parsed.hostname === new URL(base).hostname) return parsed.toString();
    return fallback;
  } catch { return fallback; }
}

export async function GET(req: NextRequest) {
  const frontendUrl = resolveOrigin(req);
  const redirectUri = `${frontendUrl}/api/auth/google/callback`;

  const savedState = req.cookies.get("google_oauth_state")?.value;
  const returnUrl = req.cookies.get("google_oauth_return")?.value || "/";
  const popupNonce = req.cookies.get("google_oauth_popup")?.value || "";
  const queryState = req.nextUrl.searchParams.get("state");
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");
  const isPopup = !!popupNonce;

  const popupResponse = (ok: boolean, reason: string, sessionToken?: string) => {
    const payload = JSON.stringify({ type: "ns:google-auth", ok, nonce: popupNonce, error: ok ? undefined : reason }).replace(/</g, "\\u003c");
    const target = JSON.stringify(frontendUrl);
    const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>ورود با گوگل</title></head><body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f8fafc;color:#0f172a"><p style="font-size:14px;font-weight:700">${ok ? "ورود موفق؛ در حال بازگشت…" : "ورود ناموفق؛ در حال بستن…"}</p><script>(function(){var d=${payload};try{if(window.opener){window.opener.postMessage(d,${target});}}catch(e){}setTimeout(function(){window.close();},150);})();</script></body></html>`;
    const res = new NextResponse(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    if (sessionToken) res.cookies.set({ name: SESSION_COOKIE, value: sessionToken, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE });
    res.cookies.delete("google_oauth_state");
    res.cookies.delete("google_oauth_return");
    res.cookies.delete("google_oauth_popup");
    return res;
  };

  const fail = (reason: string) => {
    console.error(`[google/callback] FAIL reason=${reason} redirect_uri=${redirectUri}`);
    return isPopup ? popupResponse(false, reason) : NextResponse.redirect(`${frontendUrl}/account?auth_error=${reason}`);
  };

  if (error) return fail(`google_${error}`);
  if (!code || !queryState) return fail("cancelled");
  if (!savedState || savedState !== queryState) return fail("state_mismatch");

  const creds = await googleCreds();
  if (!creds.id) return fail("no_client_id");
  if (!creds.secret) return fail("no_client_secret");

  const client = new OAuth2Client(creds.id, creds.secret);

  /* ۱) تبادل code با توکن روی TLS مستقیم با گوگل */
  let tokens: any;
  try {
    const r = await client.getToken({ code, redirect_uri: redirectUri });
    tokens = r.tokens;
  } catch (e: any) {
    const detail = e?.response?.data?.error_description || e?.response?.data?.error || e?.message || String(e);
    console.error("[google/callback] TOKEN EXCHANGE FAILED:", detail, "| redirect_uri:", redirectUri);
    if (/redirect_uri_mismatch/i.test(detail)) return fail("redirect_uri_mismatch");
    if (/invalid_grant/i.test(detail)) return fail("invalid_grant");
    if (/invalid_client/i.test(detail)) return fail("invalid_client");
    if (/ENOTFOUND|EAI_AGAIN|ETIMEDOUT|ECONNRESET|fetch failed|network/i.test(detail)) return fail("google_unreachable");
    return fail("token_exchange_failed");
  }
  if (!tokens?.id_token) return fail("no_token");

  /* ۲) اعتبارسنجی محلی claimها (OIDC Core 3.1.3.7 — TLS trust) */
  let payload: any;
  try {
    payload = decodeIdTokenPayload(tokens.id_token);
  } catch (e: any) {
    console.error("[google/callback] ID TOKEN DECODE FAILED:", e?.message || e);
    return fail("malformed_token");
  }
  const now = Math.floor(Date.now() / 1000);
  if (!["accounts.google.com", "https://accounts.google.com"].includes(payload?.iss)) {
    console.error("[google/callback] bad iss:", payload?.iss); return fail("bad_issuer");
  }
  if (payload?.aud !== creds.id) {
    console.error("[google/callback] bad aud:", payload?.aud); return fail("bad_audience");
  }
  if (!payload?.exp || Number(payload.exp) < now - 60) return fail("token_expired");
  if (!payload?.sub || !payload?.email) return fail("invalid_payload");

  /* cross-check اختیاری (اگر هاست در دسترس باشد) */
  try { await remoteCrossCheck(tokens.id_token, creds.id); }
  catch { return fail("token_mismatch"); }

  /* ۳) ساخت/یافتن کاربر در Core */
  let data: any;
  try {
    const nodeRes = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/google/resolve-user`), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-ns-secret": process.env.NS_INTERNAL_SECRET || "" },
      body: JSON.stringify({
        email: payload.email,
        email_verified: payload.email_verified === true,
        sub: payload.sub,
        name: payload.name || payload.email.split("@")[0],
        avatar: payload.picture || null,
      }),
      signal: AbortSignal.timeout(10000),
    });
    data = await nodeRes.json().catch(() => null);
    if (!data?.ok || !data.session_token) {
      console.error("[google/callback] resolve-user failed:", nodeRes.status, JSON.stringify(data));
      return fail("backend_error");
    }
  } catch (e: any) {
    console.error("[google/callback] CORE UNREACHABLE:", e?.message || e);
    return fail("core_unreachable");
  }

  console.log(`[google/callback] SUCCESS email=${payload.email} popup=${isPopup}`);
  if (isPopup) return popupResponse(true, "", data.session_token);
  const res = NextResponse.redirect(toAbsoluteUrl(returnUrl, frontendUrl));
  res.cookies.set({ name: SESSION_COOKIE, value: data.session_token, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE });
  res.cookies.delete("google_oauth_state");
  res.cookies.delete("google_oauth_return");
  res.cookies.delete("google_oauth_popup");
  return res;
}
