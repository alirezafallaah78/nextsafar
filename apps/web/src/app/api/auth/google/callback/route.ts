import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import { coreApiUrl } from "@/lib/api/core-client";
import { SESSION_COOKIE, SESSION_MAX_AGE, CORE_AUTH_BASE } from "@/lib/api/auth-config";

async function googleCreds(): Promise<{ id: string; secret: string }> {
  try {
    const r = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/google/credentials`), {
      headers: { "x-ns-secret": process.env.NS_INTERNAL_SECRET || "" },
      signal: AbortSignal.timeout(5000),
    });
    const d = await r.json().catch(() => null);
    if (d?.ok && d.client_id) {
      if (!d.client_secret) console.error("[google/callback] credentials OK but client_secret EMPTY (decryption/key issue)");
      return { id: d.client_id, secret: d.client_secret || "" };
    }
    console.error("[google/callback] credentials rejected:", r.status, JSON.stringify(d));
  } catch (e: any) {
    console.error("[google/callback] credentials fetch failed:", e?.message || e);
  }
  return { id: process.env.GOOGLE_CLIENT_ID || "", secret: process.env.GOOGLE_CLIENT_SECRET || "" };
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
  const frontendUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";
  const origin = new URL(frontendUrl).origin;

  const savedState = req.cookies.get("google_oauth_state")?.value;
  const returnUrl = req.cookies.get("google_oauth_return")?.value || "/";
  const popupNonce = req.cookies.get("google_oauth_popup")?.value || "";
  const queryState = req.nextUrl.searchParams.get("state");
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");
  const isPopup = !!popupNonce;

  const popupResponse = (ok: boolean, reason: string, sessionToken?: string) => {
    const payload = JSON.stringify({ type: "ns:google-auth", ok, nonce: popupNonce, error: ok ? undefined : reason }).replace(/</g, "\\u003c");
    const target = JSON.stringify(origin);
    const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>ورود با گوگل</title></head><body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f8fafc;color:#0f172a"><p style="font-size:14px;font-weight:700">${ok ? "ورود موفق؛ در حال بازگشت…" : "ورود ناموفق؛ در حال بستن…"}</p><script>(function(){var d=${payload};try{if(window.opener){window.opener.postMessage(d,${target});}}catch(e){}setTimeout(function(){window.close();},150);})();</script></body></html>`;
    const res = new NextResponse(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    if (sessionToken) res.cookies.set({ name: SESSION_COOKIE, value: sessionToken, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE });
    res.cookies.delete("google_oauth_state");
    res.cookies.delete("google_oauth_return");
    res.cookies.delete("google_oauth_popup");
    return res;
  };

  const fail = (reason: string) => isPopup ? popupResponse(false, reason) : NextResponse.redirect(`${frontendUrl}/account?auth_error=${reason}`);

  if (error || !code || !queryState) return fail("cancelled");
  if (!savedState || savedState !== queryState) return fail("state_mismatch");

  try {
    const creds = await googleCreds();
    if (!creds.id || !creds.secret) { console.error("[google/callback] missing client id/secret"); return fail("not_configured"); }
    const client = new OAuth2Client(creds.id, creds.secret);
    const { tokens } = await client.getToken({ code, redirect_uri: `${frontendUrl}/api/auth/google/callback` });
    if (!tokens.id_token) return fail("no_token");
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: creds.id });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) return fail("invalid_payload");

    const nodeRes = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/google/resolve-user`), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-ns-secret": process.env.NS_INTERNAL_SECRET || "" },
      body: JSON.stringify({ email: payload.email, email_verified: payload.email_verified === true, sub: payload.sub, name: payload.name || payload.email.split("@")[0], avatar: payload.picture || null }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await nodeRes.json().catch(() => null);
    if (!data?.ok || !data.session_token) { console.error("[google/callback] resolve-user failed:", nodeRes.status, JSON.stringify(data)); return fail("backend_error"); }

    if (isPopup) return popupResponse(true, "", data.session_token);
    const res = NextResponse.redirect(toAbsoluteUrl(returnUrl, frontendUrl));
    res.cookies.set({ name: SESSION_COOKIE, value: data.session_token, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE });
    res.cookies.delete("google_oauth_state");
    res.cookies.delete("google_oauth_return");
    res.cookies.delete("google_oauth_popup");
    return res;
  } catch (e: any) {
    console.error("[google/callback] EXCEPTION:", e?.response?.data || e?.message || e);
    return fail("exception");
  }
}
