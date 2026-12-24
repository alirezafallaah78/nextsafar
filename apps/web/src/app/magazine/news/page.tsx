import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Newspaper } from "lucide-react";
import { CategoryHero, CategoryHeroInfo, CATEGORY_HERO_IMAGES } from "@/components/shared/hero";
import ExchangeRatesWidget from "@/components/exchange/ExchangeRatesWidget";
import { getNewsPosts, formatFaDate } from "@/lib/api/home";

export const revalidate = 600;
export const metadata: Metadata = {
  title: "اخبار گردشگری | سفر بعدی ایرانیان",
  description: "تازه‌ترین اخبار گردشگری، پرواز، هتل و ویزا به‌همراه نرخ روز ارز.",
  alternates: { canonical: "/magazine/news" },
};

export default async function TravelNewsPage() {
  const news = await getNewsPosts(24);
  return (
    <>
      <CategoryHero image={CATEGORY_HERO_IMAGES.guides} alt="اخبار گردشگری" srTitle="اخبار گردشگری - سفر بعدی ایرانیان" />
      <CategoryHeroInfo badge="اخبار گردشگری" title="تازه‌های دنیای سفر" description="جدیدترین اخبار گردشگری، پرواز، هتل و ویزا؛ به‌همراه نرخ روز ارز برای برنامه‌ریزی سفر." showFeatures={false} />
      <div className="ns-container space-y-6 pb-12">
        <ExchangeRatesWidget />
        {news.length === 0 ? (
          <p className="py-16 text-center text-sm text-text-muted">فعلاً خبری منتشر نشده است.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
            {news.map((n) => (
              <Link key={n.id} href={`/magazine/news/${n.slug}`} className="group overflow-hidden rounded-lg border border-border bg-white transition-all hover:border-primary/40 hover:shadow-card-hover">
                <div className="relative aspect-[16/10] overflow-hidden bg-bg-sec">
                  {n.image ? (
                    <Image src={n.image} alt={n.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center"><Newspaper className="h-8 w-8 text-text-muted/40" /></div>
                  )}
                </div>
                <div className="p-4">
                  <p className="mb-1.5 text-[10px] font-bold text-primary">{n.category || "خبر گردشگری"}{n.date ? ` • ${formatFaDate(n.date)}` : ""}</p>
                  <h3 className="line-clamp-2 text-xs font-bold leading-6 transition group-hover:text-primary md:text-sm">{n.title}</h3>
                  {n.excerpt && <p className="mt-1.5 line-clamp-2 text-[11px] leading-5 text-text-muted">{n.excerpt}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
