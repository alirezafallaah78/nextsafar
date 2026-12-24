import type { ElementType } from "react";
import { StaticHero, CTABand } from "@/components/static";
import type { Crumb } from "@/components/static/Breadcrumb";

/* اگر محتوا HTML باشد همان رندر می‌شود؛ اگر متن ساده باشد به پاراگراف تبدیل می‌شود */
function toHtml(raw: string): string {
  if (/<[a-z][\s\S]*>/i.test(raw)) return raw;
  const esc = raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br/>")}</p>`).join("");
}

export default function CmsStaticPage({
  icon, title, subtitle, breadcrumb, html,
}: {
  icon?: ElementType; title: string; subtitle?: string; breadcrumb: Crumb[]; html: string;
}) {
  return (
    <>
      <StaticHero icon={icon} title={title} subtitle={subtitle} breadcrumb={breadcrumb} />
      <section className="ns-container pb-12">
        <div
          className="max-w-3xl mx-auto space-y-4 text-sm text-text leading-8 [&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:text-text-strong [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-text-strong [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pr-6 [&_ol]:list-decimal [&_ol]:pr-6 [&_a]:text-primary [&_a]:underline [&_img]:rounded-lg [&_img]:max-w-full"
          dangerouslySetInnerHTML={{ __html: toHtml(html) }}
        />
      </section>
      <CTABand
        title="سؤالی دارید؟"
        text="تیم پشتیبانی ما آماده‌ی پاسخ‌گویی است."
        primary={{ label: "تماس با ما", href: "/contact-us" }}
        secondary={{ label: "صفحه اصلی", href: "/" }}
      />
    </>
  );
}
