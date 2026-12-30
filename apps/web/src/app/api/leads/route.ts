import { NextResponse } from "next/server";
import { RateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { assertSameOrigin, readJsonLimited } from "@/lib/security/origin-guard";

const CORE =
  process.env.CORE_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3000/api/v1";

const limiter = new RateLimiter({ windowMs: 60 * 60 * 1000, limit: 10, name: "leads" });

const LEAD_TYPES = new Set(["FLIGHT_QUERY", "HOTEL_QUERY", "TOUR_CUSTOM", "PRICE_ALERT", "CONSULT"]);
const LEGACY_SOURCE_MAP: Record<string, string> = {
  "home-price-alert": "PRICE_ALERT",
  "tour-request": "TOUR_CUSTOM",
  "hotel-request": "HOTEL_QUERY",
  "flight-request": "FLIGHT_QUERY",
  "visa-request": "CONSULT",
  consult: "CONSULT",
};

/* نرمال‌سازی موبایل: ارقام فارسی/عربی، پیشوندهای +98/0098/98 */
const normalizePhone = (raw: string): string | null => {
  let s = raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s\-()]/g, "");
  if (s.startsWith("+98")) s = "0" + s.slice(3);
  else if (s.startsWith("0098")) s = "0" + s.slice(4);
  else if (s.startsWith("98") && s.length === 12) s = "0" + s.slice(2);
  return /^09\d{9}$/.test(s) ? s : null;
};

const str = (v: unknown, max = 200): string | undefined => {
  const s = typeof v === "string" ? v.trim() : "";
  return s ? s.slice(0, max) : undefined;
};

export async function POST(req: Request) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;
  const rl = await limiter.check(`ip:${getClientIp(req)}`);
  if (!rl.success) return rateLimitResponse(rl);

  const body = await readJsonLimited(req, 12_000);
  if (!body) return NextResponse.json({ ok: false, message: "درخواست نامعتبر است." }, { status: 400 });
  if (String(body.website ?? "").trim() !== "") return NextResponse.json({ ok: true, duplicate: true }); // honeypot

  let payload: Record<string, unknown>;
  const leadTypeRaw = String(body.leadType ?? "");

  if (LEAD_TYPES.has(leadTypeRaw)) {
    /* فرم جدید — فرم‌های استعلام/جستجو */
    const phone = body.phone != null ? normalizePhone(String(body.phone)) : null;
    if (body.phone != null && !phone) {
      return NextResponse.json({ ok: false, message: "شماره موبایل معتبر وارد کن." }, { status: 422 });
    }
    const pax = Number(body.passengerCount);
    payload = {
      leadType: leadTypeRaw,
      phone: phone ?? undefined,
      email: str(body.email, 120),
      customerName: str(body.customerName, 80),
      message: str(body.message, 1500),
      preferredDate: str(body.preferredDate, 30),
      passengerCount: Number.isInteger(pax) && pax > 0 ? pax : undefined,
      relatedTourId: str(body.relatedTourId, 40),
      relatedHotelId: str(body.relatedHotelId, 40),
      relatedHotelSlug: str(body.relatedHotelSlug, 120),
      payload: typeof body.payload === "object" && body.payload !== null ? body.payload : {},
      source: str(body.source, 50) ?? "WEB",
    };
  } else {
    /* فرم قدیمی — LeadCaptureBand / Newsletter */
    const contact = String(body.contact ?? "").trim();
    const phone = normalizePhone(contact);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    if (!phone && !isEmail) {
      return NextResponse.json({ ok: false, message: "ایمیل یا شماره موبایل معتبر وارد کن." }, { status: 422 });
    }
    const source = String(body.source ?? "home-price-alert");
    payload = {
      leadType: LEGACY_SOURCE_MAP[source] ?? "CONSULT",
      phone: phone ?? undefined,
      email: isEmail ? contact : undefined,
      message: str(body.message, 1500),
      payload: { legacySource: source },
      source: `LEGACY_${source}`.slice(0, 50),
    };
  }

  try {
    const res = await fetch(`${CORE}/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => null)) as
      | { success?: boolean; data?: { id?: string | null; deduped?: boolean }; message?: unknown }
      | null;
    if (!res.ok || !data?.success) {
      const message =
        res.status === 429
          ? "تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کن."
          : typeof data?.message === "string"
            ? data.message
            : "خطا در ثبت درخواست؛ اطلاعات را بررسی کن.";
      return NextResponse.json({ ok: false, message }, { status: res.status === 429 ? 429 : 502 });
    }
    const deduped = Boolean(data.data?.deduped);
    return NextResponse.json({ ok: true, id: data.data?.id ?? null, duplicate: deduped, deduped });
  } catch {
    return NextResponse.json({ ok: false, message: "خطا در ارتباط با سرور؛ دوباره تلاش کن." }, { status: 502 });
  }
}
