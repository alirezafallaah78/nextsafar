import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { StaticHero, LegalLayout, CTABand } from "@/components/static";
import { SITE } from "@/lib/constants/site";
import { getCmsPage } from "@/lib/api/pages";
import CmsStaticPage from "@/components/static/CmsStaticPage";
import { TERMS } from "@/data/static/terms";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getCmsPage("terms");
  const title = cms?.metaTitle || "قوانین و مقررات";
  const description = cms?.metaDescription || "قوانین استفاده از خدمات رزرو و سفر در سفر بعدی ایرانیان.";
  return {
    title,
    description,
    keywords: cms?.metaKeywords || undefined,
    alternates: { canonical: `${SITE.url}/terms` },
    openGraph: { title, description, url: `${SITE.url}/terms`, type: "article" },
    robots: { index: true, follow: true },
  };
}

export default async function TermsPage() {
  const cms = await getCmsPage("terms");
  if (cms && cms.content) return <CmsStaticPage icon={FileText} title={TERMS.title} subtitle="شرایط استفاده از خدمات و رزرو در سفر بعدی." breadcrumb={[{ label: "قوانین و مقررات" }]} html={cms.content} />;
  return (
    <>
      <StaticHero
        icon={FileText}
        title={TERMS.title}
        subtitle="شرایط استفاده از خدمات و رزرو در سفر بعدی."
        breadcrumb={[{ label: "قوانین و مقررات" }]}
      />
      <LegalLayout doc={TERMS} />
      <CTABand
        title="سؤالی درباره قوانین دارید؟"
        text="تیم پشتیبانی ما آماده‌ی پاسخ‌گویی است."
        primary={{ label: "تماس با ما", href: "/contact-us" }}
        secondary={{ label: "حریم خصوصی", href: "/privacy" }}
      />
    </>
  );
}