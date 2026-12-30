import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryHero, CATEGORY_HERO_IMAGES } from "@/components/shared/hero";
import VisaInfoSection from "@/components/visas/VisaInfoSection";
import VisaBookForm from "@/components/visas/VisaBookForm";
import { getVisaBySlug } from "@/lib/api/visas-wp";
import { getCoreVisa } from "@/lib/api/visas-core";
import { getExchangeRates } from "@/lib/api/exchange";
import { toDisplay } from "@/lib/exchange";
import type { VisaBookingRow } from "@/types/visa";

export const metadata: Metadata = { title: "رزرو ویزا | سفر بعدی ایرانیان", robots: { index: false, follow: false } };

const CUR: Record<string, string> = { USD: "دلار", EUR: "یورو", TRY: "لیر", AED: "درهم", GBP: "پوند", CAD: "دلار کانادا", AUD: "دلار استرالیا", CNY: "یوان", JPY: "ین", IRR: "ریال", IRT: "تومان" };
const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n));
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo));

interface Props { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>> }

export default async function VisaBookPage({ params, searchParams }: Props) {
  const raw = (await params).slug;
  const slug = decodeURIComponent(raw);
  const sp = await searchParams;

  const visa = await getVisaBySlug(slug);
  if (!visa) notFound();

  const [core, fx] = await Promise.all([getCoreVisa(slug), getExchangeRates()]);
  const rows: VisaBookingRow[] = core?.variants?.length
    ? core.variants.map((v) => ({ variantId: v.id, type: v.type, duration: v.duration, person: v.person, price: v.price ?? 0, currency: v.currency }))
    : visa.prices.map((p) => ({ variantId: null, type: p.type, duration: p.duration, person: p.person, price: p.price, currency: p.currency }));
  if (!rows.length) notFound();

  const idx = clamp(Number(sp.v ?? 0), 0, rows.length - 1);
  const row = rows[idx];
  const adults = clamp(Number(sp.adults ?? 1), 1, 9);
  const children = clamp(Number(sp.children ?? 0), 0, 9);

  const childRow = rows.find((r) => r.type === row.type && /کودک/.test(r.person || "")) ?? row;

  /* محاسبه مبلغ در سرور، با واحد پول سایت */
  const unitLabel = fx?.display_label ?? "ریال";
  const perAdult = row.price > 0 ? toDisplay(row.price, row.currency, fx) : null;
  const perChild = childRow.price > 0 ? toDisplay(childRow.price, childRow.currency, fx) : null;
  const total = perAdult != null ? perAdult * adults + (perChild ?? perAdult) * children : null;
  const foreignPerAdult = row.price > 0 ? `${fa(row.price)} ${CUR[(row.currency || "").toUpperCase()] || row.currency}` : "استعلامی";

  const heroImg = visa.banner || visa.image || CATEGORY_HERO_IMAGES.visas;

  return (
    <div className="min-h-screen bg-white pb-24 lg:pb-12">
      <CategoryHero image={heroImg} alt={visa.title} srTitle={visa.title} />
      <VisaInfoSection title={visa.title} category={visa.category} flag={visa.flag} issue={visa.issue} expiry={visa.expiry} />
      <div className="ns-container py-6 md:py-8">
        <VisaBookForm
          slug={visa.slug} visaTitle={visa.title} row={row}
          adults={adults} children={children}
          unitLabel={unitLabel} perAdult={perAdult} perChild={perChild} total={total}
          foreignPerAdult={foreignPerAdult}
          issueFrom={visa.issueFrom} issueTo={visa.issueTo} variantIndex={idx}
        />
      </div>
    </div>
  );
}
