import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Home, Newspaper, Tag } from "lucide-react";
import BreadcrumbNav from "@/components/shared/common/BreadcrumbNav";
import { CTABand } from "@/components/static";
import NewsExplorer from "@/components/news/NewsExplorer";
import NewsExchangeTicker from "@/components/news/NewsExchangeTicker";
import { getWpNews, getNewsCategories } from "@/lib/api/news-wp";
import { INITIAL_NEWS_COUNT } from "@/lib/news";
import { faDigits } from "@/lib/api/hotels";
import { SITE_URL } from "@/lib/site-url";

export const revalidate = 300;

interface Props { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const cats = await getNewsCategories();
  return cats.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cats = await getNewsCategories();
  const term = cats.find((c) => c.slug === slug);
  if (!term) return { title: "دسته‌بندی یافت نشد", robots: { index: false } };

  const title = `اخبار ${term.name}`;
  const description = term.description || `تازه‌ترین اخبار ${term.name} در مجله سفر بعدی ایرانیان؛ به‌روزترین رویدادهای گردشگری ${term.name}.`;
  return {
    title,
    description,
    alternates: { canonical: `/magazine/news/category/${slug}` },
    openGraph: { title, description, type: "website", url: `/magazine/news/category/${slug}`, images: term.image ? [term.image] : undefined },
  };
}

export default async function NewsCategoryPage({ params }: Props) {
  const { slug } = await params;
  const categories = await getNewsCategories();
  const term = categories.find((c) => c.slug === slug);
  if (!term) notFound();

  const { items, total } = await getWpNews({ page: 1, perPage: INITIAL_NEWS_COUNT, categoryId: term.id });

  const breadLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "اخبار گردشگری", item: `${SITE_URL}/magazine/news` },
      { "@type": "ListItem", position: 3, name: term.name, item: `${SITE_URL}/magazine/news/category/${term.slug}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadLd) }} />

      <div className="ns-container pt-5 md:pt-8 space-y-6 md:space-y-8 pb-12">
        <BreadcrumbNav items={[
          { label: "خانه", href: "/", icon: Home },
          { label: "اخبار گردشگری", href: "/magazine/news", icon: Newspaper },
          { label: term.name },
        ]} />

        {/* هدر دسته — سبک‌تر از هیرو اصلی */}
        <header className="rounded-2xl border border-border bg-gradient-to-l from-primary-lightest/60 via-white to-white p-5 md:p-7">
          <div className="inline-flex items-center gap-2 mb-2">
            <Tag className="w-4 h-4 text-primary" />
            <span className="text-xs font-bold text-primary">دسته‌بندی اخبار</span>
          </div>
          <h1 className="text-xl md:text-3xl font-extrabold text-text-strong">اخبار {term.name}</h1>
          <p className="mt-2 text-sm text-text-muted leading-7 max-w-2xl">
            {term.description || `${faDigits(total)} خبر در دسته «${term.name}»؛ تازه‌ترین رویدادهای گردشگری را دنبال کنید.`}
          </p>
        </header>

        <NewsExchangeTicker />
        <NewsExplorer
          key={term.slug}
          initialItems={items}
          initialTotal={total}
          categories={categories}
          activeCategory={term}
        />
      </div>

      <CTABand
        title="سفر بعدی‌ات را با اخبار به‌روز برنامه‌ریزی کن"
        text="در کنار اخبار، راهنماهای سفر و تورهای نکست‌سفر را هم ببین."
        primary={{ label: "همه اخبار", href: "/magazine/news" }}
        secondary={{ label: "راهنمای سفر", href: "/magazine/guide" }}
      />
    </>
  );
}