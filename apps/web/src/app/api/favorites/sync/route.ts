import { NextResponse } from "next/server";
import { buildApiUrl } from "@/lib/api/config";

const WP_ROUTE = "/nextsafar/v1/account/hotel-favorites";

/** POST: merge دو طرفه علاقه‌مندی‌ها با سرور (رفع #10) */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const clientItems = body?.items && Array.isArray(body.items) ? body.items : [];

  try {
    const cookie = req.headers.get("cookie") ?? "";

    // ✅ مرحله ۱: آیتم‌های فعلی سرور را بخوان
    const currentRes = await fetch(buildApiUrl(WP_ROUTE), {
      headers: { Cookie: cookie },
      cache: "no-store",
    });
    const currentData = currentRes.ok
      ? await currentRes.json().catch(() => null)
      : null;
    const serverItems: any[] = currentData?.items || [];

    // ✅ مرحله ۲: merge دو طرفه بر اساس key
    //    برای key های تکراری، جدیدترین timestamp برنده می‌شود
    const merged = new Map<string, any>();
    for (const item of serverItems) {
      if (item?.key) merged.set(item.key, item);
    }
    for (const item of clientItems) {
      if (!item?.key) continue;
      const existing = merged.get(item.key);
      if (!existing || (item.ts || 0) > (existing.ts || 0)) {
        merged.set(item.key, item);
      }
    }

    const mergedItems = Array.from(merged.values());

    // ✅ مرحله ۳: لیست merge شده را به WP ذخیره کن
    const saveRes = await fetch(buildApiUrl(WP_ROUTE), {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ items: mergedItems }),
      cache: "no-store",
    });

    if (!saveRes.ok) {
      return NextResponse.json({ ok: false, guest: true });
    }

    const savedData = await saveRes.json();
    // ✅ لیست نهایی authoritative را به کلاینت برگردان
    return NextResponse.json({
      ok: true,
      items: savedData.items ?? mergedItems,
    });
  } catch {
    return NextResponse.json({ ok: false, guest: true });
  }
}

/** GET: دریافت لیست از سرور */
export async function GET(req: Request) {
  try {
    const cookie = req.headers.get("cookie") ?? "";
    const r = await fetch(buildApiUrl(WP_ROUTE), {
      headers: { Cookie: cookie },
      cache: "no-store",
    });
    if (!r.ok) return NextResponse.json({ ok: false, items: [] });
    return NextResponse.json(await r.json());
  } catch {
    return NextResponse.json({ ok: false, items: [] });
  }
}