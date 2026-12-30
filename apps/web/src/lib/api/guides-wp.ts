/**
 * لایه داده راهنمای سفر — فقط وردپرس (بدون mock)
 * قرارداد: ns_terms / ns_images پلاگین (مشابه hotel و destination)
 * + فال‌بک به REST استاندارد وردپرس (_embedded) تا وقتی قرارداد پلاگین کامل شود
 */
import { unstable_cache } from "next/cache";
import { wpFetchSafe } from "./fetch-safe";
import { faDigits } from "./hotels";
import type { Guide, GuideCountryTerm, GuideCityTerm } from "@/types/guide";

const PLACEHOLDER = "/images/placeholder.svg";
const WORDS_PER_MINUTE = 200;

interface NsTermRef {
  id: number;
  name: string;
  slug: string;
}

interface WpTerm {
  id: number;
  name: string;
  slug: string;
  parent: number;
  description: string;
  count: number;
  ns_images?: { flag?: string | null; image?: string | null; banner?: string | null };
}

interface EmbeddedTerm {
  id: number;
  name: string;
  slug: string;
  taxonomy: string;
  parent?: number;
}

interface EmbeddedMedia {
  source_url?: string;
  media_type?: string;
  media_details?: { sizes?: Record<string, { source_url?: string }> };
}

interface WpGuidePost {
  id: number;
  slug: string;
  date?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  featured_image?: { url?: string } | null;
  ns_meta?: { country_en?: string; city_en?: string };
  ns_terms?: { country?: NsTermRef | null; city?: NsTermRef | null };
  _embedded?: {
    "wp:term"?: EmbeddedTerm[][];
    "wp:featuredmedia"?: EmbeddedMedia[];
  };
}

const stripHtml = (html = ""): string =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8217;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const slugify = (s = ""): string =>
  s
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

/* ═══ زمان مطالعه: ~۲۰۰ کلمه در دقیقه ═══ */
function computeReadTime(html = ""): string {
  const words = stripHtml(html).split(" ").filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));
  return `${faDigits(minutes)} دقیقه`;
}

/* ═══ تصویر شاخص: featured_image پلاگین ← _embedded ← null ═══ */
function featuredImage(post: WpGuidePost): string | null {
  const media = post._embedded?.["wp:featuredmedia"]?.[0];
  const embedded =
    media && media.media_type !== "image"
      ? null
      : media?.media_details?.sizes?.large?.source_url ?? media?.source_url ?? null;
  return post.featured_image?.url || embedded || null;
}

/* ═══ کشور/شهر: ns_terms ← ترم‌های _embedded ← والدِ ترم شهر ═══ */
function resolveTerms(post: WpGuidePost, countryById: Map<number, NsTermRef>) {
  let country: NsTermRef | null = post.ns_terms?.country ?? null;
  let city: NsTermRef | null = post.ns_terms?.city ?? null;

  if (!country || !city) {
    const terms = (post._embedded?.["wp:term"] ?? [])
      .flat()
      .filter((t) => t?.taxonomy === "travelguide_category");

    const cityTerm = terms.find((t) => (t.parent ?? 0) > 0);
    const countryTerm = terms.find((t) => (t.parent ?? 0) === 0);

    if (!city && cityTerm) {
      city = { id: cityTerm.id, name: cityTerm.name, slug: cityTerm.slug };
    }
    if (!country) {
      if (countryTerm) {
        country = { id: countryTerm.id, name: countryTerm.name, slug: countryTerm.slug };
      } else if (cityTerm) {
        /* پست فقط ترم شهر دارد → کشور از والد ترم پیدا می‌شود */
        const parent = countryById.get(cityTerm.parent ?? 0);
        if (parent) country = parent;
      }
    }
  }

  return { country, city };
}

/* ═══ Mapper: پست WP → Guide (بدون content تا لیستینگ سبک بماند) ═══ */
export function mapWpGuide(
  post: WpGuidePost,
  countryById: Map<number, NsTermRef> = new Map(),
): Guide {
  const ns = post.ns_meta ?? {};
  const { country, city } = resolveTerms(post, countryById);

  const country_name = country?.name || ns.country_en || "";
  const city_name = city?.name || ns.city_en || "";

  return {
    id: post.id,
    slug: post.slug,
    title: stripHtml(post.title?.rendered) || post.slug,
    excerpt: stripHtml(post.excerpt?.rendered) || stripHtml(post.content?.rendered).slice(0, 160),
    image: featuredImage(post),
    date: post.date ?? null,
    country_slug: country?.slug || slugify(ns.country_en || ""),
    country_name,
    city_slug: city?.slug || slugify(ns.city_en || ""),
    city_name,
    category: city_name || country_name || "راهنمای سفر",
    readTime: computeReadTime(post.content?.rendered),
  };
}

/* ═══ دریافت همه راهنماها (صفحه‌بندی WP — مشابه مقاصد) ═══ */
async function fetchAllWpGuidePosts(): Promise<WpGuidePost[]> {
  const all: WpGuidePost[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await wpFetchSafe<WpGuidePost[]>(
      `/wp/v2/travelguide?per_page=100&page=${page}&_embed=1`,
      { next: { revalidate: 300 } },
    );
    if (!batch) break;
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

/* ═══ دسته‌بندی کشور/شهر از travelguide_category (والد=کشور، فرزند=شهر) ═══ */
export const getGuideCategories = unstable_cache(
  async (): Promise<{ countries: GuideCountryTerm[]; cities: GuideCityTerm[] }> => {
    const terms = await wpFetchSafe<WpTerm[]>(
      "/wp/v2/travelguide_category?per_page=100&hide_empty=false",
      { next: { revalidate: 300 } },
    );
    if (!terms || terms.length === 0) return { countries: [], cities: [] };

    const countries: GuideCountryTerm[] = terms
      .filter((t) => t.parent === 0)
      .map((t) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        image: t.ns_images?.image || t.ns_images?.banner || PLACEHOLDER,
        banner: t.ns_images?.banner || t.ns_images?.image || "",
        description: t.description || "",
        count: t.count || 0,
        cities: [],
      }));

    const cities: GuideCityTerm[] = terms
      .filter((t) => t.parent > 0)
      .map((t) => ({
        id: t.id,
        countryId: t.parent,
        name: t.name,
        slug: t.slug,
        image: t.ns_images?.image || PLACEHOLDER,
        banner: t.ns_images?.banner || "",
        description: t.description || "",
        count: t.count || 0,
      }));

    countries.forEach((c) => {
      c.cities = cities.filter((ci) => ci.countryId === c.id);
    });

    return { countries, cities };
  },
  ["guide-categories-wp"],
  { revalidate: 300, tags: ["guide-categories"] },
);

const toTermRef = (c: GuideCountryTerm): NsTermRef => ({ id: c.id, name: c.name, slug: c.slug });

export const getWpGuides = unstable_cache(
  async (): Promise<Guide[]> => {
    const [posts, { countries }] = await Promise.all([
      fetchAllWpGuidePosts(),
      getGuideCategories(),
    ]);
    const countryById = new Map<number, NsTermRef>(
      countries.map((c): [number, NsTermRef] => [c.id, toTermRef(c)]),
    );
    return posts.map((p) => mapWpGuide(p, countryById)).filter((g) => g.title);
  },
  ["wp-guides-all"],
  { revalidate: 300, tags: ["guides", "guide-categories"] },
);
/* ═══ جزئیات راهنما (content + seo + meta) — راهنما کشور/شهر دارد ═══ */
export async function getWpGuideBySlug(slug: string): Promise<Guide | null> {
  const cached = unstable_cache(
    async (): Promise<Guide | null> => {
      const bySlug = (s: string) =>
        wpFetchSafe<WpGuidePost[]>(`/wp/v2/travelguide?slug=${s}&_embed=1`, { next: { revalidate: 300, tags: ["guides"] } });
      let posts = await bySlug(encodeURIComponent(slug));
      if (!posts?.length && /[^\x00-\x7F]/.test(slug)) posts = await bySlug(encodeURIComponent(encodeURIComponent(slug)));
      if (!posts?.length) return null;
      const raw = posts[0] as WpGuidePost & {
        modified?: string;
        yoast_head_json?: { title?: string; description?: string; og_image?: { url?: string }[]; robots?: { index?: string } };
        ns_meta?: Record<string, unknown>;
    guide_info?: Record<string, unknown>;
      };
      const { countries } = await getGuideCategories();
      const countryById = new Map(countries.map((c) => [c.id, { id: c.id, name: c.name, slug: c.slug }]));
      const base = mapWpGuide(raw, countryById);
      const y = raw.yoast_head_json;
      return {
        ...base,
        modified: raw.modified ?? null,
        content: raw.content?.rendered ?? null,
        meta: (raw.ns_meta as Record<string, string>) ?? null,
        guide_info: (raw.guide_info as Record<string, string>) ?? null,
        seo: {
          title: y?.title || null,
          description: y?.description || null,
          ogImage: y?.og_image?.[0]?.url || null,
          noindex: (y?.robots?.index ?? "").toLowerCase() === "noindex",
        },
      };
    },
    ["wp-guide-by-slug", slug],
    { revalidate: 300, tags: ["guides", `guide-${slug}`] },
  );
  return cached();
}

/* ═══ راهنماهای مرتبط (هم‌شهر ← هم‌کشور ← جدیدترین) ═══ */
export async function getRelatedGuides(guide: Guide, limit = 3): Promise<Guide[]> {
  try {
    const all = await getWpGuides();
    const pool = all.filter((g) => g.id !== guide.id);
    const sameCity = guide.city_slug ? pool.filter((g) => g.city_slug === guide.city_slug) : [];
    const sameCountry = guide.country_slug ? pool.filter((g) => g.country_slug === guide.country_slug && g.city_slug !== guide.city_slug) : [];
    const rest = pool.filter((g) => !sameCity.includes(g) && !sameCountry.includes(g));
    return [...sameCity, ...sameCountry, ...rest].slice(0, limit);
  } catch { return []; }
}
