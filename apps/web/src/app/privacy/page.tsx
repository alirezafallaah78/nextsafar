import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { StaticHero, LegalLayout, CTABand } from "@/components/static";
import { SITE } from "@/lib/constants/site";
import { getCmsPage } from "@/lib/api/pages";
import CmsStaticPage from "@/components/static/CmsStaticPage";
import { PRIVACY } from "@/data/static/privacy";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getCmsPage("privacy");
  const title = cms?.metaTitle || "حریم خصوصی";
  const description = cms?.metaDescription || "سیاست حفظ حریم خصوصی و محافظت از داده‌های کاربران سفر بعدی.";
  return {
    title,
    description,
    keywords: cms?.metaKeywords || undefined,
    alternates: { canonical: `${SITE.url}/privacy` },
    openGraph: { title, description, url: `${SITE.url}/privacy`, type: "article" },
    robots: { index: true, follow: true },
  };
}

export default async function PrivacyPage() {
  const cms = await getCmsPage("privacy");
  if (cms && cms.content) return <CmsStaticPage icon={ShieldCheck} title={PRIVACY.title} subtitle="چگونه از داده‌های شما جمع‌آوری، استفاده و محافظت می‌کنیم." breadcrumb={[{ label: "حریم خصوصی" }]} html={cms.content} />;
  return (
    <>
      <StaticHero
        icon={ShieldCheck}
        title={PRIVACY.title}
        subtitle="چگونه از داده‌های شما جمع‌آوری، استفاده و محافظت می‌کنیم."
        breadcrumb={[{ label: "حریم خصوصی" }]}
      />
      <LegalLayout doc={PRIVACY} />
      <CTABand
        title="حریم خصوصی شما، تعهد ما"
        text="برای درخواست دسترسی یا حذف داده‌ها با ما در تماس باشید."
        primary={{ label: "تماس با ما", href: "/contact-us" }}
        secondary={{ label: "قوانین و مقررات", href: "/terms" }}
      />
    </>
  );
}