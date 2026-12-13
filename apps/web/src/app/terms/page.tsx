import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { StaticHero, LegalLayout, CTABand } from "@/components/static";
import { SITE } from "@/lib/constants/site";
import { TERMS } from "@/data/static/terms";

export const metadata: Metadata = {
  title: "قوانین و مقررات",
  description: "قوانین استفاده از خدمات رزرو و سفر در سفر بعدی ایرانیان.",
  alternates: { canonical: `${SITE.url}/terms` },
};

export default function TermsPage() {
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