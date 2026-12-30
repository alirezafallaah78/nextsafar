import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Home, Newspaper } from "lucide-react";
import ArticleLayout from "@/components/magazine/article/ArticleLayout";
import ArticleRelated from "@/components/magazine/article/ArticleRelated";
import ArticleSourceBox from "@/components/magazine/article/ArticleSourceBox";
import ExchangeRatesWidget from "@/components/exchange/ExchangeRatesWidget";
import { CTABand } from "@/components/static";
import { getWpNewsBySlug, getRelatedNews } from "@/lib/api/news-wp";
import { SITE_URL } from "@/lib/site-url";
import { SITE } from "@/lib/constants/site";

export const revalidate = 300;
interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getWpNewsBySlug(slug);
  if (!post) return { title: "خبر یافت نشد", robots: { index: false } };
  const title = post.seo?.title || post.title;
  const description = (post.seo?.description || post.excerpt).slice(0, 160);
  const image = post.seo?.ogImage || post.image;
  return {
    title: post.seo?.title ? { absolute: post.seo.title } : post.title,
    description,
    alternates: { canonical: `/magazine/news/${post.slug}` },
    robots: post.seo?.noindex ? { index: false, follow: true } : undefined,
    openGraph: { title, description, type: "article", url: `/magazine/news/${post.slug}`, publishedTime: post.date ?? undefined, modifiedTime: post.modified ?? undefined, section: post.category?.name, images: image ? [image] : undefined },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  };
}

export default async function TravelNewsDetail({ params }: Props) {
  const { slug } = await params;
  const post = await getWpNewsBySlug(slug);
  if (!post) notFound();
  const related = await getRelatedNews(post, 3);
  const url = `${SITE_URL}/magazine/news/${post.slug}`;

  const crumbs = [
    { label: "خانه", href: "/", icon: Home },
    { label: "مجله سفر", href: "/magazine" },
    { label: "اخبار گردشگری", href: "/magazine/news", icon: Newspaper },
    ...(post.category ? [{ label: post.category.name, href: `/magazine/news/category/${post.category.slug}` }] : []),
    { label: post.title },
  ];

  const newsLd = {
    "@context": "https://schema.org", "@type": "NewsArticle",
    headline: post.title.slice(0, 110), description: post.excerpt || undefined,
    image: post.image ? [post.image] : undefined,
    datePublished: post.date ?? undefined, dateModified: post.modified ?? post.date ?? undefined,
    inLanguage: "fa-IR", articleSection: post.category?.name,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: { "@type": "Organization", name: post.source?.name || SITE.nameFa, url: post.source?.url || SITE_URL },
    publisher: { "@type": "Organization", name: SITE.nameFa, logo: { "@type": "ImageObject", url: `${SITE_URL}/icon.svg` } },
    isBasedOn: post.source?.url || undefined,
  };
  const breadLd = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: "href" in c && c.href ? `${SITE_URL}${c.href === "/" ? "" : c.href}` : url })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(newsLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadLd) }} />
      <ArticleLayout
        breadcrumb={crumbs}
        categoryLabel={post.category?.name} categoryHref={post.category ? `/magazine/news/category/${post.category.slug}` : null}
        title={post.title} excerpt={post.excerpt} image={post.image} imageCredit={post.source?.imageCredit}
        date={post.date} modified={post.modified} readTime={post.readTime}
        authorName={post.source?.name || SITE.nameFa}
        html={post.content ?? ""} shareUrl={url}
        favoriteSource="travelnews" favoriteId={post.id}
        sidebar={(post.source?.name || post.source?.url)
          ? <ArticleSourceBox name={post.source?.name} url={post.source?.url} originalPubDate={post.source?.originalPubDate} />
          : undefined}
        afterBody={<div className="mt-8"><ExchangeRatesWidget title="نرخ روز ارز مسافرتی" /></div>}
        related={<ArticleRelated title="اخبار مرتبط" linkHref="/magazine/news" linkLabel="همه اخبار"
          items={related.map((n) => ({ id: n.id, slug: n.slug, title: n.title, excerpt: n.excerpt, image: n.image, category: n.category?.name ?? "", date: n.date, readTime: n.readTime, href: `/magazine/news/${n.slug}` }))} />}
      />
      <CTABand title="سفر بعدی‌ات را با اخبار به‌روز برنامه‌ریزی کن" text="از اخبار امروز الهام بگیر و با راهنماهای نکست‌سفر، تور و هتل مناسب را انتخاب کن."
        primary={{ label: "مشاهده تورها", href: "/tours" }} secondary={{ label: "همه اخبار", href: "/magazine/news" }} />
    </>
  );
}
