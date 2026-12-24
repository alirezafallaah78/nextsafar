import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Newspaper, ArrowLeft } from "lucide-react";
import { CategoryHero, CategoryHeroInfo, CATEGORY_HERO_IMAGES } from "@/components/shared/hero";
import MagazineSection from "@/components/home/MagazineSection";

export const metadata: Metadata = {
  title: "مجله سفر | سفر بعدی ایرانیان",
  description:
    "راهنماهای کامل سفر به شهرها و کشورهای مختلف به‌همراه تازه‌ترین اخبار گردشگری؛ مجله سفر بعدی ایرانیان.",
  openGraph: {
    title: "مجله سفر | سفر بعدی ایرانیان",
    description: "راهنماهای سفر و اخبار گردشگری",
    images: [CATEGORY_HERO_IMAGES.guides],
  },
};

const SECTIONS = [
  { href: "/magazine/guide", icon: BookOpen, title: "راهنمای سفر", desc: "راهنمای کامل شهرها و کشورهای مختلف" },
  { href: "/magazine/news", icon: Newspaper, title: "اخبار گردشگری", desc: "تازه‌های دنیای سفر، پرواز و هتل" },
];

export default function MagazinePage() {
  return (
    <>
      <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="image" href={CATEGORY_HERO_IMAGES.guides} fetchPriority="high" />

      <CategoryHero
        image={CATEGORY_HERO_IMAGES.guides}
        alt="مجله سفر بعدی ایرانیان"
        srTitle="مجله سفر - راهنماها و اخبار گردشگری"
      />
      <CategoryHeroInfo
        badge="مجله سفر"
        title="راهنماها و تجربه‌های خواندنی سفر"
        description="از راهنمای کامل مقصدها تا تازه‌ترین اخبار گردشگری؛ هر آنچه برای برنامه‌ریزی یک سفر خوب نیاز دارید."
        showFeatures={false}
      />

      <div className="ns-container grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-5 pb-2">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.href}
              href={s.href}
              className="group flex items-center gap-3 rounded-xl border border-border bg-white p-4 md:p-5 hover:border-primary/40 hover:shadow-card-hover transition-all"
            >
              <div className="w-11 h-11 rounded-lg bg-primary-lightest flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-sm md:text-base font-extrabold text-text-strong group-hover:text-primary transition">{s.title}</h2>
                <p className="text-[11px] md:text-xs text-text-muted mt-0.5">{s.desc}</p>
              </div>
              <ArrowLeft className="w-4 h-4 text-text-muted opacity-0 group-hover:opacity-100 group-hover:-translate-x-1 transition-all shrink-0" />
            </Link>
          );
        })}
      </div>

      <MagazineSection />
    </>
  );
}
