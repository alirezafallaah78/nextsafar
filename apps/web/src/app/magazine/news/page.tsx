import type { Metadata } from "next";
import Link from "next/link";
import { CategoryHero, CategoryHeroInfo, CATEGORY_HERO_IMAGES } from "@/components/shared/hero";
import { CTABand } from "@/components/static";
import NewsExplorer from "@/components/news/NewsExplorer";
import NewsExchangeTicker from "@/components/news/NewsExchangeTicker";
import { getWpNews, getNewsCategories } from "@/lib/api/news-wp";
import { INITIAL_NEWS_COUNT } from "@/lib/news";
import { SITE_URL } from "@/lib/site-url";

export const revalidate = 300;

const TITLE = "اخبار گردشگری";
const DESC = "تازه‌ترین اخبار گردشگری ایران و جهان؛ پرواز، هتل، ویزا و مقاصد سفر به‌همراه نرخ روز ارز مسافرتی — هر روز به‌روز در مجله سفر بعدی ایرانیان.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: "/magazine/news" },
  openGraph: {
    title: TITLE, description: DESC, type: "website",
    url: "/magazine/news", images: [CATEGORY_HERO_IMAGES.news],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
};

export default async function TravelNewsPage() {
  const [{ items, total }, categories] = await Promise.all([
    getWpNews({ page: 1, perPage: INITIAL_NEWS_COUNT }),
    getNewsCategories(),
  ]);

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.slice(0, 10).map((n, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "NewsArticle",
        headline: n.title,
        description: n.excerpt || undefined,
        image: n.image ?? undefined,
        datePublished: n.date ?? undefined,
        url: `${SITE_URL}/magazine/news/${n.slug}`,
      },
    })),
  };

  const breadLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "مجله سفر", item: `${SITE_URL}/magazine` },
      { "@type": "ListItem", position: 3, name: "اخبار گردشگری", item: `${SITE_URL}/magazine/news` },
    ],
  };

  return (
    <>
      <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="image" media="(min-width: 768px)" href={CATEGORY_HERO_IMAGES.news} fetchPriority="high" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadLd) }} />

      <CategoryHero
        image={CATEGORY_HERO_IMAGES.news}
        alt="اخبار گردشگری ایران و جهان"
        srTitle="اخبار گردشگری - تازه‌های دنیای سفر | سفر بعدی ایرانیان"
      />
      <CategoryHeroInfo
        badge="اخبار گردشگری"
        title="تازه‌های دنیای سفر"
        description="جدیدترین اخبار گردشگری ایران و جهان؛ از پرواز و هتل تا ویزا و نرخ ارز — هر روز به‌روز، در یک نگاه."
        showFeatures={false}
      />

      <div className="ns-container space-y-6 md:space-y-8 pb-12">
        {/* نبض بازار سفر — نرخ ارز از Node Core */}
        <NewsExchangeTicker />

        {/* صفحه یک + دسته‌بندی + جستجو + گرید اخبار */}
        <NewsExplorer initialItems={items} initialTotal={total} categories={categories} />

        {/* ═══ بلوک سئو + لینک‌سازی داخلی ═══ */}
        <section className="rounded-2xl border border-border bg-bg-sec/50 p-5 md:p-7">
          <h2 className="ns-section-title !mb-3">اخبار گردشگری نکست‌سفر؛ روزنامهٔ سفر شما</h2>
          <p className="text-sm text-text-muted leading-7">
            در بخش اخبار گردشگری «سفر بعدی ایرانیان»، مهم‌ترین رویدادهای صنعت سفر ایران و جهان را دنبال کنید:
            تغییرات قیمت پرواز و هتل، قوانین جدید ویزا، افتتاح مسیرهای هوایی، رویدادهای گردشگری و نوسانات ارز
            مسافرتی. خبرها از منابع معتبر گردشگری و خبرگزاری‌های رسمی گردآوری و بازنویسی می‌شوند و منبع هر خبر
            در صفحهٔ آن ذکر می‌شود. برای برنامه‌ریزی دقیق‌تر سفر، اخبار را در کنار راهنماهای سفر و نرخ روز ارز بخوانید.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/magazine/guide" className="ns-chip">راهنمای سفر</Link>
            <Link href="/tours" className="ns-chip">تورهای گردشگری</Link>
            <Link href="/visas" className="ns-chip">ویزای کشورها</Link>
            <Link href="/hotels" className="ns-chip">رزرو هتل</Link>
            <Link href="/destinations" className="ns-chip">مقاصد گردشگری</Link>
          </div>
        </section>
      </div>

      <CTABand
        title="سفر بعدی‌ات را هوشمندانه برنامه‌ریزی کن"
        text="از اخبار امروز الهام بگیر و با راهنماهای نکست‌سفر، تور و هتل مناسب را انتخاب کن."
        primary={{ label: "مشاهده تورها", href: "/tours" }}
        secondary={{ label: "راهنمای سفر", href: "/magazine/guide" }}
      />
    </>
  );
}