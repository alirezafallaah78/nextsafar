import { NextRequest, NextResponse } from "next/server";
import { RateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const CORE = process.env.CORE_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
const ALLOWED = [
  /^(maps|ai|exchange|public|visa|tours)\/[a-zA-Z0-9/_-]+$/,
  /^hotels(\/[a-zA-Z0-9/_-]+)?$/,
];
const limiter = new RateLimiter({ windowMs: 60_000, limit: 120, name: "core-proxy" });

type Ctx = { params: Promise<{ path: string[] }> };

async function proxy(req: NextRequest, ctx: Ctx, method: "GET" | "POST") {
  const { path } = await ctx.params;
  const joined = path.join("/");
  if (!ALLOWED.some((r) => r.test(joined))) {
    return NextResponse.json({ message: "مسیر مجاز نیست" }, { status: 403 });
  }
  const check = await limiter.check(`ip:${getClientIp(req)}`);
  if (!check.success) return rateLimitResponse(check);

  const qs = req.nextUrl.search || "";
  const headers: Record<string, string> = { cookie: req.headers.get("cookie") || "" };
  const auth = req.headers.get("authorization");
  if (auth) headers.authorization = auth;
  let body: string | undefined;
  if (method === "POST") {
    headers["Content-Type"] = "application/json";
    body = await req.text();
  }
  try {
    const res = await fetch(`${CORE}/${joined}${qs}`, {
      method, headers, body, cache: "no-store",
      signal: AbortSignal.timeout(60000),
    });
    const text = await res.text();
    const out = new NextResponse(text, {
      status: res.status,
      headers: { "Content-Type": res.headers.get("content-type") || "application/json" },
    });
    const setCookies = (res.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.() ?? [];
    for (const c of setCookies) out.headers.append("Set-Cookie", c);
    return out;
  } catch {
    return NextResponse.json({ message: "خطا در ارتباط با سرور" }, { status: 502 });
  }
}

export async function GET(req: NextRequest, ctx: Ctx) { return proxy(req, ctx, "GET"); }
export async function POST(req: NextRequest, ctx: Ctx) { return proxy(req, ctx, "POST"); }
