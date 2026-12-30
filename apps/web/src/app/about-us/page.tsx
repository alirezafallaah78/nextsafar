import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import { StaticHero, CTABand } from "@/components/static";
import { SITE } from "@/lib/constants/site";
import { getCmsPage } from "@/lib/api/pages";
import CmsStaticPage from "@/components/static/CmsStaticPage";
import { ABOUT_STATS, ABOUT_VALUES, ABOUT_TIMELINE, ABOUT_MISSION, ABOUT_AUDIENCE } from "@/data/static/about";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getCmsPage("about-us");
  const title = cms?.metaTitle || "درباره ما";
  const description = cms?.metaDescription || "آشنایی با سفر بعدی ایرانیان؛ مأموریت، ارزش‌ها و مسیر رشد ما.";
  return {
    title,
    description,
    keywords: cms?.metaKeywords || undefined,
    alternates: { canonical: `${SITE.url}/about-us` },
    openGraph: { title, description, url: `${SITE.url}/about-us`, type: "article" },
    robots: { index: true, follow: true },
  };
}

export default async function AboutPage() {
  const cms = await getCmsPage("about-us");
  if (cms && cms.content) return <CmsStaticPage icon={Building2} title={"درباره سفر بعدی"} subtitle="ما سفر را برای هر ایرانی ساده، شفاف و قابل اعتماد می‌کنیم." breadcrumb={[{ label: "درباره ما" }]} html={cms.content} />;
  const MissionIcon = ABOUT_MISSION.icon;
  const AudienceIcon = ABOUT_AUDIENCE.icon;

  return (
    <>
      <StaticHero
        icon={Building2}
        title="درباره سفر بعدی"
        subtitle="ما سفر را برای هر ایرانی ساده، شفاف و قابل اعتماد می‌کنیم."
        breadcrumb={[{ label: "درباره ما" }]}
      />

      {/* آمار */}
      <section className="ns-container pb-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-lg overflow-hidden border border-border">
          {ABOUT_STATS.map((s) => (
            <div key={s.label} className="bg-white p-5 text-center">
              <div className="text-2xl font-extrabold text-primary mb-1">{s.value}</div>
              <div className="text-xs text-text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* مأموریت / مخاطب */}
      <section className="ns-container pb-10 grid md:grid-cols-2 gap-5">
        {[ABOUT_MISSION, ABOUT_AUDIENCE].map((m, i) => {
          const Icon = i === 0 ? MissionIcon : AudienceIcon;
          return (
            <div key={m.title} className="ns-card p-6">
              <div className="w-11 h-11 rounded-xl bg-primary-lightest flex items-center justify-center mb-3">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <h2 className="text-base font-extrabold text-text-strong mb-2">{m.title}</h2>
              <p className="text-sm text-text-muted leading-7">{m.text}</p>
            </div>
          );
        })}
      </section>

      {/* ارزش‌ها */}
      <section className="ns-container pb-10">
        <h2 className="ns-section-title">ارزش‌های ما</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ABOUT_VALUES.map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="ns-card p-5">
                <div className="w-10 h-10 rounded-lg bg-primary-lightest flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="text-sm font-extrabold text-text-strong mb-1.5">{v.title}</h3>
                <p className="text-xs text-text-muted leading-6">{v.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* تایم‌لاین */}
      <section className="ns-container pb-12">
        <h2 className="ns-section-title">مسیر ما</h2>
        <ol className="relative border-s-2 border-primary/20 ps-6 space-y-6">
          {ABOUT_TIMELINE.map((t) => (
            <li key={t.year} className="relative">
              <span className="absolute -start-[31px] top-1 w-4 h-4 rounded-full bg-primary border-4 border-white" />
              <div className="text-xs font-bold text-primary mb-1">{t.year}</div>
              <h3 className="text-sm font-extrabold text-text-strong mb-1">{t.title}</h3>
              <p className="text-xs text-text-muted leading-6">{t.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <CTABand
        title="سفر بعدی‌ات را با ما بساز"
        text="هتل، تور، پرواز و ویزا را در یک پلتفرم مقایسه و رزرو کن."
        primary={{ label: "شروع جستجو", href: "/" }}
        secondary={{ label: "تماس با ما", href: "/contact-us" }}
      />
    </>
  );
}