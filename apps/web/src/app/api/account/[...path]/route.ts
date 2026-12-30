import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { coreApiUrl } from "@/lib/api/core-client";
import { SESSION_COOKIE, CORE_AUTH_BASE } from "@/lib/api/auth-config";
import { assertSameOrigin } from "@/lib/security/origin-guard";

type Ctx = { params: Promise<{ path: string[] }> };

/* ═══ Allowlist endpoints مجاز ═══
 * هر endpoint که از طرف کلاینت قابل دسترسی است باید اینجا باشد.
 * جلوگیری از path traversal (../admin) و دسترسی به endpoints ناشناخته */
const ALLOWED_ENDPOINTS = new Set([
  "overview",
  "profile",
  "bookings",
  "favorites",
  "sessions",
  "transactions",
  "avatar",
  "phone",
]);

/* ═══ سقف سایز payload ═══ */
const MAX_JSON_SIZE = 50 * 1024; // 50KB
const MAX_FORM_SIZE = 5 * 1024 * 1024; // 5MB (آواتار)

async function proxy(req: NextRequest, method: string, ctx: Ctx) {
  if (method !== "GET") {
    const csrf = assertSameOrigin(req);
    if (csrf) return csrf;
  }
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const { path } = await ctx.params;
  const endpoint = (path ?? [])[0];
  const subpath = (path ?? []).slice(1).join("/");

  // ✅ FIX #19: بررسی allowlist
  if (!endpoint || !ALLOWED_ENDPOINTS.has(endpoint)) {
    console.warn(`[account proxy] Blocked unknown endpoint: ${endpoint}`);
    return NextResponse.json({ ok: false, error: "unknown_endpoint" }, { status: 404 });
  }

  // ✅ FIX #19: جلوگیری از path traversal
  if (subpath.includes("..") || subpath.includes("//")) {
    return NextResponse.json({ ok: false, error: "invalid_path" }, { status: 400 });
  }

  const slug = [endpoint, subpath].filter(Boolean).join("/");
  const qs = req.nextUrl.search;

  const ct = req.headers.get("content-type") || "";
  const headers: Record<string, string> = { "x-ns-session": token };
  let body: BodyInit | undefined;

  if (method !== "GET") {
    if (ct.includes("multipart/form-data")) {
      // ✅ FIX #19: سقف سایز آپلود
      const contentLength = parseInt(req.headers.get("content-length") || "0");
      if (contentLength > MAX_FORM_SIZE) {
        return NextResponse.json(
          { ok: false, error: "file_too_large", max_mb: MAX_FORM_SIZE / 1024 / 1024 },
          { status: 413 }
        );
      }
      body = await req.formData();
    } else {
      const text = await req.text();
      // ✅ FIX #19: سقف سایز JSON
      if (text.length > MAX_JSON_SIZE) {
        return NextResponse.json(
          { ok: false, error: "payload_too_large", max_kb: MAX_JSON_SIZE / 1024 },
          { status: 413 }
        );
      }
      if (text) {
        body = text;
        headers["Content-Type"] = "application/json";
      }
    }
  }

  try {
    const res = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/account/${slug}${qs}`), {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (e) {
    console.error(`[account proxy] ${slug}`, e);
    return NextResponse.json(
      { ok: false, error: "backend_unavailable" },
      { status: 502 }
    );
  }
}

export const GET = (r: NextRequest, c: Ctx) => proxy(r, "GET", c);
export const POST = (r: NextRequest, c: Ctx) => proxy(r, "POST", c);
export const DELETE = (r: NextRequest, c: Ctx) => proxy(r, "DELETE", c);