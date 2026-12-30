import { NextRequest, NextResponse } from "next/server";
import { coreApiUrl } from "@/lib/api/core-client";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  try {
    const r = await fetch(coreApiUrl("/payments/zarinpal/verify"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}), signal: AbortSignal.timeout(20000),
    });
    const d = await r.json().catch(() => null);
    return NextResponse.json(d ?? { success: false }, { status: r.status });
  } catch {
    return NextResponse.json({ success: false, data: { message: "خطا در تأیید پرداخت" } }, { status: 502 });
  }
}
