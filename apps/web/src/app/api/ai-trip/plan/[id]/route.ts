import { NextRequest, NextResponse } from "next/server";

const CORE = process.env.CORE_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

/* پروکسی دریافت وضعیت برنامه از Node.js Core */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const res = await fetch(`${CORE}/ai/trip/plan/${id}`, {
      headers: { cookie: req.headers.get("cookie") || "" },
      cache: "no-store",
      signal: AbortSignal.timeout(100000),
    });
    const text = await res.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return NextResponse.json({ status: "pending", message: "سرور در حال پردازش است..." }, { status: 200 });
    }
    const out = NextResponse.json(data, { status: res.status });
    const setCookies = (res.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.() ?? [];
    for (const c of setCookies) out.headers.append("Set-Cookie", c);
    return out;
  } catch {
    return NextResponse.json({ status: "pending", message: "خطای موقت شبکه" }, { status: 200 });
  }
}
