import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock, CalendarCheck, FileText, CheckCircle2, Stamp } from "lucide-react";
import { CategoryHero, CATEGORY_HERO_IMAGES } from "@/components/shared/hero";
import BreadcrumbNav from "@/components/shared/common/BreadcrumbNav";
import { TourCta } from "@/components/tours/ui/buttons";
import { getVisaBySlug, getWpVisas } from "@/lib/api/visas-wp";
import { getCoreVisa } from "@/lib/api/visas-core";
import VisaBooking from "@/components/visas/VisaBooking";
import { formatFa } from "@/lib/api/home";
import { getExchangeRates } from "@/lib/api/exchange";
import { toToman } from "@/lib/exchange";

interface Props { params: Promise<{ slug: string }> }
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";
const CUR: Record<string, string> = { USD: "دلار", EUR: "یورو", TRY: "لیر", AED: "درهم", GBP: "پوند", CAD: "دلار کانادا", IRR: "تومان", IRT: "تومان", TOMAN: "تومان", AUD: "دلار استرالیا", CNY: "یوان", JPY: "ین" };
const curLabel = (c?: string | null) => (c ? CUR[c.toUpperCase()] || c : "");

export async function generateStaticParams() {
  const visas = await getWpVisas();
  return visas.map((v) => ({ slug: v.slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const visa = await getVisaBySlug(slug);
  if (!visa) return { title: "ویزا یافت نشد" };
  const img = visa.banner || visa.image;
  return {
    title: `${visa.title} | سفر بعدی ایرانیان`,
    description: visa.excerpt || `اطلاعات کامل ${visa.title}، مدارک، قیمت و زمان صدور`,
    alternates: { canonical: `${SITE_URL}/visas/${visa.slug}` },
    openGraph: { title: visa.title, description: visa.excerpt || "", ...(img ? { images: [img] } : {}) },
  };
}

export default async function VisaDetailPage({ params }: Props) {
  const { slug } = await params;
  const visa = await getVisaBySlug(slug);
  if (!visa) notFound();
  const [core, fx] = await Promise.all([getCoreVisa(slug), getExchangeRates()]);
  const priceRows = core?.variants?.length
    ? core.variants.map((v) => ({ variantId: v.id as string | null, type: v.type, duration: v.duration, person: v.person, price: v.price ?? 0, currency: v.currency, priceToman: v.priceToman ?? null }))
    : visa.prices.map((p) => ({ variantId: null as string | null, type: p.type, duration: p.duration, person: p.person, price: p.price, currency: p.currency, priceToman: null }));
  const startToman = visa.price_min ? toToman(visa.price_min, visa.currency, fx) : null;

  const heroImg = visa.banner || visa.image || CATEGORY_HERO_IMAGES.visas;
  const bookBase = `/contact-us?visa=${encodeURIComponent(visa.slug)}&visaName=${encodeURIComponent(visa.title)}`;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Service",
    name: visa.title, description: visa.excerpt || undefined,
    ...(visa.image ? { image: visa.image } : {}),
    offers: visa.price_min ? { "@type": "Offer", price: visa.price_min, priceCurrency: visa.currency || "USD" } : undefined,
  };

  return (
    <div className="min-h-screen bg-white pb-24 lg:pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <CategoryHero image={heroImg} alt={visa.title} srTitle={visa.title} />

      <div className="ns-container py-6 md:py-8">
        <BreadcrumbNav items={[{ label: "خانه", href: "/" }, { label: "ویزاها", href: "/visas" }, { label: visa.title, href: "" }]} />

        <header className="mb-6 md:mb-8">
          {visa.category && <span className="mb-3 inline-flex rounded-full bg-visa/10 px-3 py-1 text-[12px] font-bold text-visa">{visa.category}</span>}
          <h1 className="text-2xl font-extrabold leading-tight text-text-strong md:text-3xl">{visa.title}</h1>
          <div className="mt-4 flex flex-wrap gap-3">
            {visa.issue && (
              <span className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-white px-3 py-2 text-[13px] font-bold text-text-strong shadow-sm">
                <Clock className="h-4 w-4 text-visa" /> زمان صدور: {visa.issue}
              </span>
            )}
            {visa.expiry && (
              <span className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-white px-3 py-2 text-[13px] font-bold text-text-strong shadow-sm">
                <CalendarCheck className="h-4 w-4 text-visa" /> اعتبار: {visa.expiry}
              </span>
            )}
          </div>
        </header>

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-8">
            {/* قیمت انواع ویزا */}
            <VisaBooking slug={visa.slug} title={visa.title} rows={priceRows} />

            {/* مدارک مورد نیاز */}
            {visa.documents.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-extrabold text-text-strong md:text-xl">مدارک مورد نیاز</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {visa.documents.map((d, i) => (
                    <div key={i} className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-white p-3.5 shadow-sm">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-visa" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-text-strong">{d.name}</div>
                        {d.note && <div className="mt-0.5 text-[12px] leading-5 text-text-muted">{d.note}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* توضیحات */}
            {(visa.description || visa.content) && (
              <section>
                <h2 className="mb-4 text-lg font-extrabold text-text-strong md:text-xl">توضیحات</h2>
                <div
                  className="rounded-2xl border border-border/60 bg-white p-5 text-sm leading-8 text-text shadow-sm md:p-6 [&_a]:text-primary [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-lg [&_h2]:font-extrabold [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:font-bold [&_li]:mb-1 [&_p]:mb-3 [&_strong]:font-bold [&_ul]:list-disc [&_ul]:ps-5"
                  dangerouslySetInnerHTML={{ __html: visa.description || visa.content || "" }}
                />
              </section>
            )}
          </div>

          {/* سایدبار رزرو */}
          <aside className="space-y-4 lg:sticky lg:top-[calc(var(--ns-header-offset)+1rem)]">
            <div className="overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-border bg-bg-sec px-4 py-3">
                <Stamp className="h-4 w-4 text-visa" />
                <h3 className="text-sm font-extrabold text-text-strong">درخواست ویزا</h3>
              </div>
              <div className="space-y-3 p-4">
                {visa.price_min ? (
                  <div className="rounded-xl bg-bg-sec p-3">
                    <div className="text-[12px] text-text-muted">شروع قیمت از</div>
                    <div className="text-xl font-black tabular-nums text-visa">{formatFa(Math.round(visa.price_min))} <span className="text-[12px] font-bold text-text-muted">{curLabel(visa.currency)}</span></div>
                    {startToman != null && <div className="mt-1 text-[13px] font-bold tabular-nums text-text-muted">≈ {formatFa(startToman)} تومان</div>}
                  </div>
                ) : null}
                {visa.issue && <div className="flex items-center justify-between text-[13px]"><span className="text-text-muted">زمان صدور</span><span className="font-bold text-text-strong">{visa.issue}</span></div>}
                {visa.expiry && <div className="flex items-center justify-between text-[13px]"><span className="text-text-muted">اعتبار</span><span className="font-bold text-text-strong">{visa.expiry}</span></div>}
                <TourCta href={bookBase} size="md" fullWidth>درخواست رزرو ویزا</TourCta>
                <TourCta href="/visas" variant="outline" size="sm" fullWidth>مشاهده همه ویزاها</TourCta>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
