import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryHero, CATEGORY_HERO_IMAGES } from "@/components/shared/hero";
import BreadcrumbNav from "@/components/shared/common/BreadcrumbNav";
import { getVisaBySlug, getWpVisas } from "@/lib/api/visas-wp";
import { getCoreVisa } from "@/lib/api/visas-core";
import VisaInfoSection from "@/components/visas/VisaInfoSection";
import VisaPriceTable from "@/components/visas/VisaPriceTable";
import VisaDocuments from "@/components/visas/VisaDocuments";
import VisaBookingPanel from "@/components/visas/VisaBookingPanel";
import type { VisaBookingRow } from "@/types/visa";

interface Props { params: Promise<{ slug: string }> }
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";
const prose = "text-[12px] leading-7 text-text [&_a]:text-primary [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-lg [&_h2]:font-extrabold [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:font-bold [&_li]:mb-1 [&_p]:mb-3 [&_strong]:font-bold [&_ul]:list-disc [&_ul]:ps-5 [&_img]:rounded-lg [&_img]:max-w-full";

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
  const core = await getCoreVisa(slug);
  const rows: VisaBookingRow[] = core?.variants?.length
    ? core.variants.map((v) => ({ variantId: v.id, type: v.type, duration: v.duration, person: v.person, price: v.price ?? 0, currency: v.currency }))
    : visa.prices.map((p) => ({ variantId: null, type: p.type, duration: p.duration, person: p.person, price: p.price, currency: p.currency }));

  const heroImg = visa.banner || visa.image || CATEGORY_HERO_IMAGES.visas;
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

      {/* سکشن تیتر + پرچم + زمان صدور/اعتبار — بین هیرو و بردکرامپ */}
      <VisaInfoSection title={visa.title} category={visa.category} flag={visa.flag} issue={visa.issue} expiry={visa.expiry} />

      <div className="ns-container py-6 md:py-8">
        <BreadcrumbNav items={[{ label: "خانه", href: "/" }, { label: "ویزاها", href: "/visas" }, { label: visa.title, href: "" }]} />

        <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-8">
            {/* متن کوتاه metabox */}
            {visa.description && (
              <section className="rounded-lg border border-border/60 bg-white p-5 shadow-sm md:p-6">
                <div className={prose} dangerouslySetInnerHTML={{ __html: visa.description }} />
              </section>
            )}

            {/* جدول قیمت */}
            <VisaPriceTable rows={rows} />

            {/* مدارک مورد نیاز */}
            <VisaDocuments documents={visa.documents} />

            {/* متن اصلی پست */}
            {visa.content && (
              <section>
                <h2 className="mb-4 text-lg font-extrabold text-text-strong md:text-xl">درباره این ویزا</h2>
                <div className={`rounded-lg border border-border/60 bg-white p-5 shadow-sm md:p-6 ${prose}`} dangerouslySetInnerHTML={{ __html: visa.content }} />
              </section>
            )}
          </div>

          {/* سایدبار رزرو (دسکتاپ) + دکمه شناور (موبایل) */}
          <VisaBookingPanel slug={visa.slug} rows={rows} />
        </div>
      </div>
    </div>
  );
}
