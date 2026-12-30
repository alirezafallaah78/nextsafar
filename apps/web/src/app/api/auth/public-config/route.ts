import { NextRequest, NextResponse } from "next/server";
import { coreApiUrl } from "@/lib/api/core-client";
import { CORE_AUTH_BASE } from "@/lib/api/auth-config";

export async function GET() {
  try {
    const r = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/public-config`), {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) {
      return NextResponse.json({ ok: true, google: { enabled: false, client_id: "" } });
    }
    const d = await r.json();
    return NextResponse.json(d);
  } catch (error) {
    console.error("[public-config] Error:", error);
    return NextResponse.json({ ok: true, google: { enabled: false, client_id: "" } });
  }
}
