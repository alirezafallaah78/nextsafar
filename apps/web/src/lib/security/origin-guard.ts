import { NextResponse } from "next/server";

/** جلوگیری از CSRF: فقط Origin هم‌مبدأ مجاز است. */
export function assertSameOrigin(req: Request): Response | null {
  const origin = req.headers.get("origin");
  if (!origin) return null;
  const allowed = new Set<string>();
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) { allowed.add("https://" + host); allowed.add("http://" + host); }
  for (const key of ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_FRONTEND_URL"]) {
    const v = process.env[key];
    if (v) { try { allowed.add(new URL(v).origin); } catch { /* noop */ } }
  }
  let got = "";
  try { got = new URL(origin).origin; } catch { got = origin; }
  if (allowed.has(got)) return null;
  return NextResponse.json(
    { success: false, error: { code: "FORBIDDEN", message: "Cross-origin request blocked" } },
    { status: 403 },
  );
}

/** سقف اندازه‌ی body */
export async function readJsonLimited(req: Request, maxBytes = 50_000): Promise<Record<string, unknown> | null> {
  const len = Number(req.headers.get("content-length") || "0");
  if (len > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try { return JSON.parse(text) as Record<string, unknown>; } catch { return null; }
}
