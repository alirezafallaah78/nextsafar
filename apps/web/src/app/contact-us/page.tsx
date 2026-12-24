import type { Metadata } from "next";
import { Headphones } from "lucide-react";
import { StaticHero, InfoCard, ContactForm } from "@/components/static";
import FAQSection from "@/components/shared/sections/FAQSection";
import { SITE } from "@/lib/constants/site";
import { getCmsPage } from "@/lib/api/pages";
import CmsStaticPage from "@/components/static/CmsStaticPage";
import { CONTACT_CHANNELS, CONTACT_FAQ } from "@/data/static/contact";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getCmsPage("contact-us");
  const title = cms?.metaTitle || "تماس با ما";
  const description = cms?.metaDescription || "راه‌های ارتباط با سفر بعدی ایرانیان؛ تلفن، ایمیل، آدرس و فرم تماس.";
  return {
    title,
    description,
    keywords: cms?.metaKeywords || undefined,
    alternates: { canonical: `${SITE.url}/contact-us` },
    openGraph: { title, description, url: `${SITE.url}/contact-us`, type: "article" },
    robots: { index: true, follow: true },
  };
}

export default async function ContactPage() {
  const cms = await getCmsPage("contact-us");
  if (cms && cms.content) return <CmsStaticPage icon={Headphones} title={"تماس با ما"} subtitle="پاسخ‌گوی شما هستیم؛ از طریق تلفن، ایمیل یا فرم زیر در ارتباط باشید." breadcrumb={[{ label: "تماس با ما" }]} html={cms.content} />;
  return (
    <>
      <StaticHero
        icon={Headphones}
        title="تماس با ما"
        subtitle="پاسخ‌گوی شما هستیم؛ از طریق تلفن، ایمیل یا فرم زیر در ارتباط باشید."
        breadcrumb={[{ label: "تماس با ما" }]}
      />

      <section className="ns-container pb-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CONTACT_CHANNELS.map((c) => (
          <InfoCard key={c.title} icon={c.icon} title={c.title} href={c.href} actionLabel={c.action}>
            {c.lines.map((l) => (
              <div key={l} dir={c.title === "تلفن پشتیبانی" || c.title === "ایمیل" ? "ltr" : undefined}>
                {l}
              </div>
            ))}
          </InfoCard>
        ))}
      </section>

      <section className="ns-container pb-10 grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <ContactForm />
        <div className="ns-card overflow-hidden">
          <iframe
            title="نقشه دفتر مرکزی"
            src={`https://www.google.com/maps?q=${encodeURIComponent(SITE.address)}&output=embed`}
            className="w-full h-[320px] border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      <section className="ns-container pb-12">
        <FAQSection title="پرسش‌های پرتکرار" items={CONTACT_FAQ} supportPhone={SITE.phone} supportText="پاسخ سؤال خود را پیدا نکردید؟ با پشتیبانی تماس بگیرید." />
      </section>
    </>
  );
}