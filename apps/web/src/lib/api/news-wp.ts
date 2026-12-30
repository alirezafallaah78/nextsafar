/**
 * لایه داده اخبار گردشگری — فقط وردپرس (CPT: travelnews)
 * قرارداد: news_info / ns_seo / featured_image / ns_images پلاگین
 * + فال‌بک _embedded و yoast_head_json
 */
import { unstable_cache } from "next/cache";
import { buildApiUrl } from "./config";
import { wpFetchSafe } from "./fetch-safe";
import { mapWpNews, stripHtml, NEWS_PER_PAGE } from "@/lib/news";
import type { NewsCategory, NewsListResult, NewsPost, WpNewsRaw } from "@/lib/news";

const EMPTY: NewsListResult = { items: [], total: 0, totalPages: 0, page: 1 };

export interface NewsQuery {
  page?: number; perPage?: number; categoryId?: number;
  search?: string; order?: "asc" | "desc";
}

/* ═══ فچ لیست با هدرهای صفحه‌بندی WP ═══ */
async function fetchNewsList(opts: NewsQuery): Promise<NewsListResult> {
  const q = new URLSearchParams({
    _embed: "1",
    per_page: String(opts.perPage ?? NEWS_PER_PAGE),
    page: String(opts.page ?? 1),
    orderby: "date",
    order: opts.order ?? "desc",
  });
  if (opts.categoryId) q.set("travelnews_category", String(opts.categoryId));
  if (opts.search) q.set("search", opts.search);

  try {
    const res = await fetch(buildApiUrl(`/wp/v2/travelnews?${q}`), {
      next: { revalidate: 300, tags: ["news"] },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return { ...EMPTY, page: opts.page ?? 1 };
    const data = await res.json();
    const arr: WpNewsRaw[] = Array.isArray(data) ? data : [];
    const total = Number(res.headers.get("x-wp-total") ?? arr.length);
    const totalPages = Number(res.headers.get("x-wp-totalpages") ?? 1);
    return {
      items: arr.map(mapWpNews).filter((n) => n.title),
      total: Number.isFinite(total) ? total : arr.length,
      totalPages: Number.isFinite(totalPages) ? totalPages : 1,
      page: opts.page ?? 1,
    };
  } catch {
    return { ...EMPTY, page: opts.page ?? 1 };
  }
}

export async function getWpNews(opts: NewsQuery = {}): Promise<NewsListResult> {
  const cached = unstable_cache(
    async () => fetchNewsList(opts),
    ["wp-news-list", JSON.stringify(opts)],
    { revalidate: 300, tags: ["news"] },
  );
  return cached();
}

/* ═══ دسته‌بندی اخبار (travelnews_category + ns_images) ═══ */
export const getNewsCategories = unstable_cache(
  async (): Promise<NewsCategory[]> => {
    const terms = await wpFetchSafe<any[]>(
      "/wp/v2/travelnews_category?per_page=100&hide_empty=true&orderby=count&order=desc",
      { next: { revalidate: 300 } },
    );
    if (!terms?.length) return [];
    return terms.map((t) => ({
      id: t.id,
      name: stripHtml(t.name ?? ""),
      slug: t.slug,
      count: t.count ?? 0,
      description: stripHtml(t.description ?? ""),
      image: t.ns_images?.image || t.ns_images?.banner || null,
      banner: t.ns_images?.banner || t.ns_images?.image || null,
    }));
  },
  ["news-categories-wp"],
  { revalidate: 300, tags: ["news", "news-categories"] },
);

/* ═══ جزئیات خبر (content + seo فقط اینجا) ═══ */
function mapDetail(raw: WpNewsRaw): NewsPost {
  const base = mapWpNews(raw);
  const y = raw.yoast_head_json;
  return {
    ...base,
    content: raw.content?.rendered ?? null,
    seo: {
      canonical: raw.ns_seo?.canonical ?? null,
      title: raw.ns_seo?.title || y?.title || null,
      description: raw.ns_seo?.description || y?.description || null,
      ogImage: raw.ns_seo?.og_image || y?.og_image?.[0]?.url || null,
      noindex: raw.ns_seo?.noindex === true || (y?.robots?.index ?? "").toLowerCase() === "noindex",
    },
  };
}

export async function getWpNewsBySlug(slug: string): Promise<NewsPost | null> {
  const cached = unstable_cache(
    async (): Promise<NewsPost | null> => {
      const bySlug = (s: string) =>
        wpFetchSafe<WpNewsRaw[]>(`/wp/v2/travelnews?slug=${s}&_embed=1`, {
          next: { revalidate: 300, tags: ["news"] },
        });

      let posts = await bySlug(encodeURIComponent(slug));
      /* اسلاگ فارسی: WP در post_name فرم percent-encoded نگه می‌دارد */
      if (!posts?.length && /[^\x00-\x7F]/.test(slug)) {
        posts = await bySlug(encodeURIComponent(encodeURIComponent(slug)));
      }
      if (!posts?.length) return null;
      return mapDetail(posts[0]);
    },
    ["wp-news-by-slug", slug],
    { revalidate: 300, tags: ["news", `news-${slug}`] },
  );
  return cached();
}

/* ═══ اخبار مرتبط (هم‌دسته، سپس جدیدترین) ═══ */
export async function getRelatedNews(post: NewsPost, limit = 3): Promise<NewsPost[]> {
  const catId = post.category?.id ?? 0;
  const cached = unstable_cache(
    async (): Promise<NewsPost[]> => {
      const q = new URLSearchParams({
        _embed: "1", per_page: String(limit + 1),
        orderby: "date", order: "desc", exclude: String(post.id),
      });
      if (catId) q.set("travelnews_category", String(catId));
      const raw = await wpFetchSafe<WpNewsRaw[]>(`/wp/v2/travelnews?${q}`, {
        next: { revalidate: 300 },
      });
      return (raw ?? []).map(mapWpNews).filter((n) => n.slug !== post.slug).slice(0, limit);
    },
    ["wp-news-related", String(post.id), String(catId)],
    { revalidate: 300, tags: ["news"] },
  );
  return cached();
}

/* ═══ ورودی‌های sitemap (سبک: فقط slug و modified) ═══ */
export const getNewsSitemapEntries = unstable_cache(
  async (): Promise<{ slug: string; modified: string | null }[]> => {
    const out: { slug: string; modified: string | null }[] = [];
    for (let page = 1; page <= 6; page++) {
      const batch = await wpFetchSafe<{ slug: string; modified?: string }[]>(
        `/wp/v2/travelnews?per_page=100&page=${page}&orderby=date&order=desc&_fields=slug,modified`,
        { next: { revalidate: 3600 } },
      );
      if (!batch?.length) break;
      out.push(...batch.map((b) => ({ slug: b.slug, modified: b.modified ?? null })));
      if (batch.length < 100) break;
    }
    return out;
  },
  ["news-sitemap"],
  { revalidate: 3600, tags: ["news"] },
);