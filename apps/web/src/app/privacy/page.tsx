import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { StaticHero, LegalLayout, CTABand } from "@/components/static";
import { SITE } from "@/lib/constants/site";
import { PRIVACY } from "@/data/static/privacy";

export const metadata: Metadata = {
  title: "حریم خصوصی",
  description: "سیاست حفظ حریم خصوصی و محافظت از داده‌های کاربران سفر بعدی.",
  alternates: { canonical: `${SITE.url}/privacy` },
};

export default function PrivacyPage() {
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