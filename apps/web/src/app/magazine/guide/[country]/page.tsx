import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Home, BookOpen } from "lucide-react";
import GuideCategoriesSection from "@/components/guides/GuideCategoriesSection";
import GuidesPage from "@/components/guides/GuidesPage";
import { ListingSkeleton } from "@/components/shared/listing";
import { getCategorySubtitle } from "@/components/shared/hero/presets";
import { CategoryHero, CategoryHeroInfo, CATEGORY_HERO_IMAGES, getGuideCountryHeroInfoProps } from "@/components/shared/hero";
import ArticleLayout from "@/components/magazine/article/ArticleLayout";
import ArticleRelated from "@/components/magazine/article/ArticleRelated";
import ArticleFactsBox from "@/components/magazine/article/ArticleFactsBox";
import { CTABand } from "@/components/static";
import { getWpGuides, getGuideCategories, getWpGuideBySlug, getRelatedGuides } from "@/lib/api/guides-wp";
import { SITE_URL } from "@/lib/site-url";

export const revalidate = 300;
interface Props { params: Promise<{ country: string }> }

export async function generateStaticParams() {
  const { countries } = await getGuideCategories();
  return countries.map((c) => ({ country: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: slug } = await params;
  const { countries } = await getGuideCategories();
  const country = countries.find((c) => c.slug === slug);
  if (country) {
    return {
      title: `راهنمای سفر به ${country.name}`,
      description: country.description || `راهنمای کامل سفر به ${country.name}؛ مقالات، نکته‌ها و تجربه‌های سفر`,
      alternates: { canonical: `/magazine/guide/${country.slug}` },
      openGraph: { images: [country.banner || country.image] },
    };
  }
  const guide = await getWpGuideBySlug(slug);
  if (guide) {
    const title = guide.seo?.title || guide.title;
    const description = (guide.seo?.description || guide.excerpt).slice(0, 160);
    const image = guide.seo?.ogImage || guide.image;
    return {
      title, description,
      alternates: { canonical: `/magazine/guide/${guide.slug}` },
      robots: guide.seo?.noindex ? { index: false, follow: true } : undefined,
      openGraph: { title, description, type: "article", url: `/magazine/guide/${guide.slug}`, publishedTime: guide.date ?? undefined, modifiedTime: guide.modified ?? undefined, images: image ? [image] : undefined },
      twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
    };
  }
  return { title: "راهنمای سفر", robots: { index: false } };
}

/* برچسب‌های فارسی — کلیدهای متاباکس راهنما (guide_info) + کلیدهای قدیمی ns_meta */
const FACT_LABELS: Record<string, string> = {
  capital: "پایتخت / شهر اصلی",
  language: "زبان رسمی",
  currency: "واحد پول",
  dial_code: "کد بین‌المللی",
  emergency: "شماره اضطراری",
  daily_cost_usd: "میانگین هزینه روزانه (دلار)",
  neighbors: "کشورهای همسایه",
  visa_required_label: "نیاز به ویزا",
  safety_level_label: "سطح امنیت",
  best_season_label: "بهترین فصل سفر",
  coords: "مختصات جغرافیایی",
  best_time: "بهترین زمان سفر", duration: "مدت پیشنهادی", cost_level: "سطح هزینه",
  season: "فصل مناسب", climate: "آب‌وهوا", transport: "حمل‌ونقل", safety: "امنیت",
  visa_required: "نیاز به ویزا",
};

/* ترتیب نمایش فیلدهای متاباکس راهنما */
const GUIDE_INFO_ORDER = [
  "capital", "language", "currency", "dial_code", "emergency",
  "daily_cost_usd", "neighbors", "visa_required_label", "safety_level_label",
  "best_season_label", "coords",
];

/* ترجمه‌ی مقادیر خامِ سلکت‌ها به فارسی */
const ENUM_FA: Record<string, string> = {
  yes: "بله", no: "خیر", on_arrival: "فرودگاهی",
  safe: "ایمن", moderate: "متوسط", risky: "پرخطر", dangerous: "خطرناک",
  spring: "بهار", summer: "تابستان", autumn: "پاییز", winter: "زمستان", all_year: "تمام سال",
};

export default async function GuideCountryPage({ params }: Props) {
  const { country: slug } = await params;
  const { countries, cities } = await getGuideCategories();
  const country = countries.find((c) => c.slug === slug);

  if (country) {
    const allGuides = await getWpGuides();
    const countryGuides = allGuides.filter((g) => g.country_slug === country.slug);
    const countryCities = cities.filter((c) => c.countryId === country.id);
    const heroImage = country.banner || country.image || CATEGORY_HERO_IMAGES.guides;
    const heroInfo = getGuideCountryHeroInfoProps(country.name, countryGuides.length);
    return (
      <>
        <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" as="image" media="(min-width: 768px)" href={heroImage} fetchPriority="high" />
        {countryGuides.length > 0 && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org", "@type": "ItemList",
            itemListElement: countryGuides.slice(0, 10).map((g, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Article", headline: g.title, description: g.excerpt || undefined, image: g.image ?? undefined, datePublished: g.date ?? undefined } })),
          }) }} />
        )}
        <CategoryHero image={heroImage} alt={`راهنمای سفر به ${country.name}`} srTitle={`راهنمای سفر به ${country.name} - سفر بعدی ایرانیان`} />
        <CategoryHeroInfo {...heroInfo} description={getCategorySubtitle("guides", country.name)} />
        {countryCities.length > 0 && (
          <GuideCategoriesSection title={`شهرهای ${country.name}`} subtitle="شهر مورد نظر خود را انتخاب کنید" citiesOnly
            countries={[{ id: country.id, name: country.name, slug: country.slug, image: country.image }]}
            cities={countryCities} initialCountryId={country.id}
            videoSrc={["/videos/destination-intro.webm"]} videoPoster="/images/categories/video-poster.webp" />
        )}
        <Suspense fallback={<ListingSkeleton />}><GuidesPage data={{ guides: countryGuides }} categoryDescription={country.description} /></Suspense>
      </>
    );
  }

  const guide = await getWpGuideBySlug(slug);
  if (!guide) notFound();
  const related = await getRelatedGuides(guide, 3);
  const url = `${SITE_URL}/magazine/guide/${guide.slug}`;
  const destination = guide.city_name || guide.country_name || null;

  const facts: { label: string; value: string }[] = [];
  if (guide.country_name) facts.push({ label: "کشور", value: guide.country_name });
  if (guide.city_name) facts.push({ label: "شهر", value: guide.city_name });

  const seenLabels = new Set(facts.map((x) => x.label));
  const pushFact = (key: string, raw: unknown) => {
    const label = FACT_LABELS[key];
    if (!label || seenLabels.has(label)) return;
    if (typeof raw !== "string") return;
    const v = raw.trim();
    if (!v) return;
    facts.push({ label, value: ENUM_FA[v] ?? v });
    seenLabels.add(label);
  };

  /* ۱) متاباکس «اطلاعات راهنمای سفر» — فقط فیلدهای پر، با ترتیب مشخص */
  const guideInfo = guide.guide_info ?? {};
  for (const key of GUIDE_INFO_ORDER) pushFact(key, guideInfo[key]);

  /* ۲) fallback: کلیدهای قدیمی ns_meta (بدون تکرار برچسب) */
  for (const [key, val] of Object.entries(guide.meta ?? {})) pushFact(key, val);

  const crumbs = [
    { label: "خانه", href: "/", icon: Home },
    { label: "مجله سفر", href: "/magazine" },
    { label: "راهنمای سفر", href: "/magazine/guide", icon: BookOpen },
    ...(guide.country_slug && guide.country_name ? [{ label: guide.country_name, href: `/magazine/guide/${guide.country_slug}` }] : []),
    { label: guide.title },
  ];

  const articleLd = {
    "@context": "https://schema.org", "@type": "Article",
    headline: guide.title.slice(0, 110), description: guide.excerpt || undefined,
    image: guide.image ? [guide.image] : undefined,
    datePublished: guide.date ?? undefined, dateModified: guide.modified ?? guide.date ?? undefined,
    inLanguage: "fa-IR", articleSection: destination ?? undefined,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: { "@type": "Organization", name: "تیم تحریریهٔ نکست‌سفر", url: SITE_URL },
    publisher: { "@type": "Organization", name: "سفر بعدی ایرانیان", logo: { "@type": "ImageObject", url: `${SITE_URL}/icon.svg` } },
  };
  const breadLd = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: "href" in c && c.href ? `${SITE_URL}${c.href === "/" ? "" : c.href}` : url })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadLd) }} />
      <ArticleLayout
        breadcrumb={crumbs}
        categoryLabel={destination} categoryHref={guide.country_slug ? `/magazine/guide/${guide.country_slug}` : null}
        title={guide.title} excerpt={guide.excerpt} image={guide.image}
        date={guide.date} modified={guide.modified} readTime={guide.readTime}
        authorName="تیم تحریریهٔ نکست‌سفر"
        html={guide.content ?? ""} shareUrl={url}
        favoriteSource="travelguide" favoriteId={guide.id}
        afterBody={<ArticleFactsBox facts={facts} destination={destination} />}
        related={<ArticleRelated title="راهنماهای مرتبط" linkHref="/magazine/guide" linkLabel="همه راهنماها"
          items={related.map((g) => ({ id: g.id, slug: g.slug, title: g.title, excerpt: g.excerpt, image: g.image, category: g.city_name || g.country_name || "", date: g.date, readTime: g.readTime, href: `/magazine/guide/${g.slug}` }))} />}
      />
      <CTABand title="سفر بعدی‌ات را با مجلهٔ سفر برنامه‌ریزی کن" text="از راهنماها و اخبار امروز الهام بگیر و تور و هتل مناسب را انتخاب کن."
        primary={{ label: "مشاهده تورها", href: "/tours" }} secondary={{ label: "همه راهنماها", href: "/magazine/guide" }} />
    </>
  );
}
