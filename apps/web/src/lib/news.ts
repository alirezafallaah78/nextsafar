/* ═══════════════════════════════════════════════════════
   NextSafar — اخبار گردشگری: تایپ‌ها + mapper خالص
   (هم سرور در news-wp.ts و هم کلاینت در NewsExplorer استفاده می‌کنند)
═══════════════════════════════════════════════════════ */
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";

export const NEWS_PER_PAGE = 12;      // صفحه‌بندی کلاینت (Load more)
export const INITIAL_NEWS_COUNT = 36; // فچ اولیه سرور

export interface NewsTermRef { id: number; name: string; slug: string }
export interface NewsSource {
  name: string | null; url: string | null;
  imageCredit: string | null; originalPubDate: string | null;
}
export interface NewsSeo {
  canonical: string | null; title: string | null; description: string | null;
  ogImage: string | null; noindex: boolean;
}
export interface NewsPost {
  id: number; slug: string; title: string; excerpt: string; image: string | null;
  date: string | null; modified: string | null;
  category: NewsTermRef | null; categories: NewsTermRef[];
  readTime: string; source: NewsSource | null;
  content?: string | null; seo?: NewsSeo | null;
}
export interface NewsCategory {
  id: number; name: string; slug: string; count: number;
  description: string; image: string | null; banner: string | null;
}
export interface NewsListResult { items: NewsPost[]; total: number; totalPages: number; page: number }

/* خام REST وردپرس */
export interface WpNewsRaw {
  id: number; slug: string; date?: string; modified?: string;
  title?: { rendered?: string }; excerpt?: { rendered?: string }; content?: { rendered?: string };
  featured_image?: { url?: string } | null;
  news_info?: { source_name?: string; source_url?: string; image_credit?: string; original_pub_date?: string };
  ns_seo?: { canonical?: string; title?: string; description?: string; og_image?: string; noindex?: boolean };
  yoast_head_json?: { title?: string; description?: string; og_image?: { url?: string }[]; robots?: { index?: string } };
  _embedded?: {
    "wp:term"?: { id: number; name: string; slug: string; taxonomy: string }[][];
    "wp:featuredmedia"?: { source_url?: string; media_type?: string; media_details?: { sizes?: Record<string, { source_url?: string }> } }[];
  };
}

export const stripHtml = (html = ""): string =>
  html.replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&#8217;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ").trim();

function featuredImage(p: WpNewsRaw): string | null {
  if (p.featured_image?.url) return p.featured_image.url;
  const m = p._embedded?.["wp:featuredmedia"]?.[0];
  if (!m || m.media_type !== "image") return null;
  return m.media_details?.sizes?.large?.source_url ?? m.source_url ?? null;
}

function newsTerms(p: WpNewsRaw): NewsTermRef[] {
  return (p._embedded?.["wp:term"] ?? [])
    .flat()
    .filter((t) => t?.taxonomy === "travelnews_category")
    .map((t) => ({ id: t.id, name: stripHtml(t.name), slug: t.slug }));
}

/* ═══ Mapper: پست WP → NewsPost (بدون content تا لیست سبک بماند) ═══ */
export function mapWpNews(p: WpNewsRaw): NewsPost {
  const categories = newsTerms(p);
  const words = stripHtml(p.content?.rendered ?? "").split(" ").filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  const info = p.news_info;
  return {
    id: p.id,
    slug: p.slug,
    title: stripHtml(p.title?.rendered) || p.slug,
    excerpt: stripHtml(p.excerpt?.rendered).slice(0, 180),
    image: featuredImage(p),
    date: p.date ?? null,
    modified: p.modified ?? null,
    categories,
    category: categories[0] ?? null,
    readTime: `${faDigits(minutes)} دقیقه`,
    source: info
      ? {
          name: info.source_name ?? null,
          url: info.source_url ?? null,
          imageCredit: info.image_credit ?? null,
          originalPubDate: info.original_pub_date ?? null,
        }
      : null,
  };
}

/* ═══ تاریخ‌ها (پایدار برای hydration) ═══ */
export function faNewsDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : faDigits(formatJalaliDate(d));
}

export function faFullDate(iso?: string | null): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" }).format(new Date(iso));
  } catch { return ""; }
}