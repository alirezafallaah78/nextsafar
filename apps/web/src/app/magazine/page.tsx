import type { Metadata } from "next";
import Link from "next/link";
import SectionHeader from "@/components/home/SectionHeader";
import PostCard from "@/components/shared/cards/PostCard";
import { CTABand } from "@/components/static";
import MagazineMasthead from "@/components/magazine/MagazineMasthead";
import MagazineDepartments from "@/components/magazine/MagazineDepartments";
import MagazineGuideSpotlight from "@/components/magazine/MagazineGuideSpotlight";
import { getWpGuides, getGuideCategories } from "@/lib/api/guides-wp";
import { getWpNews } from "@/lib/api/news-wp";
import { faNewsDate } from "@/lib/news";
import { SITE_URL } from "@/lib/site-url";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "مجله سفر",
  description: "مجلهٔ سفر بعدی ایرانیان؛ راهنمای جامع سفر به شهرها و کشورها، تازه‌ترین اخبار گردشگری و به‌زودی خاطرات سفر مسافران.",
  alternates: { canonical: "/magazine" },
  openGraph: {
    title: "مجله سفر | سفر بعدی ایرانیان",
    description: "راهنماهای سفر، اخبار گردشگری و تجربه‌های خواندنی",
    type: "website", url: "/magazine",
  },
};

const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 md:gap-5";

export default async function MagazinePage() {
  const [guides, newsRes, { countries }] = await Promise.all([
    getWpGuides(),
    getWpNews({ page: 1, perPage: 4 }),
    getGuideCategories(),
  ]);

  const featured = guides.find((g) => g.image) ?? guides[0] ?? null;
  const rest = guides.filter((g) => g.id !== featured?.id);
  const moreGuides = rest.slice(0, 3);
  const guideCards = rest.slice(3, 7);
  const latestNews = newsRes.items.slice(0, 4);

  const collectionLd = {
    "@context": "https://schema.org", "@type": "CollectionPage",
    name: "مجله سفر", url: `${SITE_URL}/magazine`,
    hasPart: {
      "@type": "ItemList",
      itemListElement: [
        ...(featured ? [{ "@type": "ListItem", position: 1, item: { "@type": "Article", headline: featured.title, url: `${SITE_URL}/magazine/guide/${featured.slug}` } }] : []),
        ...latestNews.map((n, i) => ({ "@type": "ListItem", position: i + 2, item: { "@type": "NewsArticle", headline: n.title, url: `${SITE_URL}/magazine/news/${n.slug}` } })),
      ],
    },
  };
  const breadLd = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "مجله سفر", item: `${SITE_URL}/magazine` },
    ],
  };

  return (
    <>
      <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadLd) }} />

      <MagazineMasthead guideCount={guides.length} newsCount={newsRes.total} countryCount={countries.length} />

      <div className="ns-container space-y-10 py-8 md:space-y-14 md:py-12">
        <MagazineDepartments guideCount={guides.length} newsCount={newsRes.total} />

        {/* ═══ بخش راهنمای سفر — فقط راهنما ═══ */}
        {featured && (
          <section>
            <SectionHeader title="راهنمای سفر" subtitle="راهنمای کامل مقصدها برای برنامه‌ریزی سفر" href="/magazine/guide" linkLabel="همه راهنماها" />
            <MagazineGuideSpotlight featured={featured} more={moreGuides} />
            {guideCards.length > 0 && (
              <div className={`mt-4 md:mt-5 ${GRID}`}>
                {guideCards.map((g) => (
                  <PostCard key={g.id} slug={g.slug} title={g.title} excerpt={g.excerpt} image={g.image}
                    category={g.city_name || g.country_name || ""} readTime={g.readTime}
                    date={g.date ? faNewsDate(g.date) : undefined} className="w-full" />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ═══ بخش اخبار گردشگری — فقط خبر ═══ */}
        {latestNews.length > 0 && (
          <section>
            <SectionHeader title="اخبار گردشگری" subtitle="تازه‌های دنیای سفر، پرواز، هتل و ویزا" href="/magazine/news" linkLabel="همه اخبار" />
            <div className={GRID}>
              {latestNews.map((n) => (
                <PostCard key={n.id} slug={n.slug} href={`/magazine/news/${n.slug}`} title={n.title} excerpt={n.excerpt} image={n.image}
                  category={n.category?.name ?? ""} readTime={n.readTime}
                  date={n.date ? faNewsDate(n.date) : undefined} className="w-full" />
              ))}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-border bg-bg-sec/50 p-5 md:p-7">
          <h2 className="ns-section-title !mb-3">مجلهٔ سفر؛ از الهام تا برنامه‌ریزی</h2>
          <p className="text-sm leading-7 text-text-muted">
            مجلهٔ سفر «سفر بعدی ایرانیان» خانهٔ همهٔ محتوای سفر شماست: راهنمای جامع مقصدها برای برنامه‌ریزی دقیق،
            اخبار روز گردشگری برای تصمیم‌گیری به‌موقع، و به‌زودی سفرنامه‌ها و خاطرات واقعی مسافران برای الهام‌گرفتن.
            هر بخش با هدف یک چیز ساخته شده: سفر بعدی شما، بهتر از همیشه.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/magazine/guide" className="ns-chip">راهنمای سفر</Link>
            <Link href="/magazine/news" className="ns-chip">اخبار گردشگری</Link>
            <Link href="/tours" className="ns-chip">تورهای گردشگری</Link>
            <Link href="/hotels" className="ns-chip">رزرو هتل</Link>
            <Link href="/visas" className="ns-chip">ویزای کشورها</Link>
          </div>
        </section>
      </div>

      <CTABand
        title="سفر بعدی‌ات را با مجلهٔ سفر برنامه‌ریزی کن"
        text="از راهنماها و اخبار امروز الهام بگیر و تور و هتل مناسب را انتخاب کن."
        primary={{ label: "مشاهده تورها", href: "/tours" }}
        secondary={{ label: "راهنمای سفر", href: "/magazine/guide" }}
      />
    </>
  );
}
