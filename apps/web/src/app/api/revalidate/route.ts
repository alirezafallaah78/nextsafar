import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

/**
 * وب‌هوک ری‌ولیدیت از وردپرس (NewsSeo::ping)
 * POST /api/revalidate  { secret, tags: ["news"], slug? }
 *
 * Next 16: revalidateTag آرگومان دوم (profile) می‌خواهد. چون این یک وب‌هوک بیرونی است
 * (Route Handler و نه Server Action)، طبق مستندات رسمی از { expire: 0 } استفاده می‌کنیم
 * تا کش فوراً منقضی شود و اولین درخواست بعدی داده تازه بگیرد (رفتار نسخه قبلی حفظ می‌شود).
 */
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ revalidated: false, message: "REVALIDATE_SECRET تنظیم نشده" }, { status: 503 });
  }

  let body: { secret?: string; tags?: string[]; slug?: string } = {};
  try { body = await req.json(); } catch { /* body خالی */ }

  const provided =
    body.secret ||
    req.nextUrl.searchParams.get("secret") ||
    req.headers.get("x-revalidate-secret");

  if (provided !== secret) {
    return NextResponse.json({ message: "invalid secret" }, { status: 401 });
  }

  const tags = Array.isArray(body.tags) && body.tags.length ? body.tags.slice(0, 10) : ["news"];
  for (const t of tags) revalidateTag(t, { expire: 0 });
  if (typeof body.slug === "string" && body.slug) revalidateTag(`news-${body.slug}`, { expire: 0 });

  return NextResponse.json({ revalidated: true, tags, now: Date.now() });
}
