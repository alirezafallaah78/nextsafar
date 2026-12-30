/**
 * لایه داده مقاصد گردشگری — فقط وردپرس (بدون mock)
 * قرارداد: ns_meta / ns_gallery / ns_terms پلاگین (class-destination-rest.php)
 */
import { unstable_cache } from "next/cache";
import { wpFetchSafe } from "./fetch-safe";
import { getFeaturedImage } from "./wordpress";
import type { Destination } from "@/types/destination";

const PLACEHOLDER = "/images/placeholder.svg";

interface NsTermRef { id: number; name: string; slug: string }

interface NsMeta {
  type_raw?: string;
  rating?: number;
  reviews?: number;
  entry_fee?: string;
  duration?: string;
  best_season?: string;
  opening_hours?: string;
  work_time?: Record<string, Array<{ from: string; to: string }>>;
  address?: string;
  name_en?: string;
  city_en?: string;
  country_en?: string;
  phone?: string;
  website?: string;
  wikipedia?: string;
  lat?: number;
  lng?: number;
  facilities?: string;
  accessibility?: string;
  more_desc?: string;
  structural?: Record<string, string>;
}

interface WpDestinationPost {
  id: number;
  slug: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  featured_image?: { url?: string } | null;
  ns_meta?: NsMeta;
  ns_gallery?: Array<{ id: number; url: string; thumb?: string; alt?: string }>;
  ns_terms?: { country?: NsTermRef | null; city?: NsTermRef | null };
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

export interface DestinationCityTerm {
  id: number; countryId: number; name: string; slug: string; image: string; banner: string; description: string; count: number;
}
export interface DestinationCountryTerm {
  id: number; name: string; slug: string; image: string; banner: string;
  description: string; count: number; cities: DestinationCityTerm[];
}

const stripHtml = (html = ""): string =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&#8217;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

const slugify = (s = ""): string =>
  s.toLowerCase().trim().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-").replace(/^-|-$/g, "");

/* ═══ نگاشت نوع مکان به دسته‌های فارسی UI ═══ */
const TYPE_MAP: Record<string, string> = {
  historical: "تاریخی", historic: "تاریخی", heritage: "تاریخی",
  monument: "تاریخی", museum: "تاریخی", gallery: "تاریخی", exhibition: "تاریخی",
  natural: "طبیعی", park: "طبیعی", garden: "طبیعی", green: "طبیعی",
  parks_gardens: "طبیعی", mountain: "طبیعی", peak: "طبیعی", hill: "طبیعی",
  beach: "طبیعی", coast: "طبیعی", sea: "طبیعی",
  urban: "مدرن", modern: "مدرن",
  cultural: "فرهنگی", culture: "فرهنگی", gastronomy: "فرهنگی",
  events_festivals: "فرهنگی", market: "فرهنگی", bazaar: "فرهنگی", souq: "فرهنگی",
  religious: "مذهبی", mosque: "مذهبی", church: "مذهبی", temple: "مذهبی", shrine: "مذهبی",
  adventure: "تفریحی", aquarium_zoo: "تفریحی", beach_recreational: "تفریحی",
};

function normalizeType(raw = ""): string {
  const key = raw.toLowerCase().trim();
  return TYPE_MAP[key] || "تفریحی";
}

function derivePriceLevel(entryFee = ""): string {
  const f = entryFee.trim();
  if (!f || /رایگان|free|^0$/i.test(f)) return "رایگان";
  return "بلیط‌دار";
}

function splitSeasons(raw = ""): string[] {
  return raw.split(/[،,、]/).map((s) => s.trim()).filter(Boolean);
}

/* ═══ Mapper ═══ */
export function mapWpDestination(post: WpDestinationPost): Destination {
  const ns = post.ns_meta ?? {};
  const countrySlug = post.ns_terms?.country?.slug || slugify(ns.country_en || "");
  const citySlug = post.ns_terms?.city?.slug || slugify(ns.city_en || "");

  return {
    id: post.id,
    title: stripHtml(post.title?.rendered) || post.slug,
    title_en: ns.name_en || "",
    slug: post.slug,
    country: countrySlug,
    country_slug: countrySlug,
    country_name: post.ns_terms?.country?.name || ns.country_en || "",
    city: citySlug,
    city_slug: citySlug,
    city_name: post.ns_terms?.city?.name || ns.city_en || "",
    type: normalizeType(ns.type_raw),
    type_raw: ns.type_raw || "",
    image: post.featured_image?.url || getFeaturedImage(post),
    gallery: (post.ns_gallery ?? []).map((g) => g.url),
    description: stripHtml(post.excerpt?.rendered) || stripHtml(post.content?.rendered),
    rating: Number(ns.rating || 0),
    reviews: Number(ns.reviews || 0),
    duration: ns.duration || "—",
    price_level: derivePriceLevel(ns.entry_fee),
    entrance_fee: ns.entry_fee || "",
    best_season: splitSeasons(ns.best_season),
    activities: [],
    highlights: [],
    coordinates: { lat: Number(ns.lat || 0), lng: Number(ns.lng || 0) },
    opening_hours: ns.opening_hours || "",
    address: ns.address || "",
    featured: false,
    phone: ns.phone || "",
    website: ns.website || "",
    wikipedia: ns.wikipedia || "",
    facilities: ns.facilities || "",
    accessibility: ns.accessibility || "",
    more_desc: ns.more_desc || "",
    structural: ns.structural,
    work_time: ns.work_time,
  };
}

async function fetchAllWpDestinationPosts(): Promise<WpDestinationPost[]> {
  const all: WpDestinationPost[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await wpFetchSafe<WpDestinationPost[]>(
      `/wp/v2/destination?per_page=100&page=${page}&_embed=1`,
      { next: { revalidate: 300 } },
    );
    if (!batch) break;
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

export const getWpDestinations = unstable_cache(
  async (): Promise<Destination[]> => {
    const posts = await fetchAllWpDestinationPosts();
    return posts.map(mapWpDestination);
  },
  ["wp-destinations-all"],
  { revalidate: 300, tags: ["destinations"] },
);

export const getWpDestinationBySlug = unstable_cache(
  async (slug: string): Promise<Destination | null> => {
    const posts = await wpFetchSafe<WpDestinationPost[]>(
      `/wp/v2/destination?slug=${encodeURIComponent(slug)}&_embed=1`,
      { next: { revalidate: 300 } },
    );
    if (posts && posts.length > 0) return mapWpDestination(posts[0]);
    const all = await getWpDestinations();
    return all.find((d) => d.slug === slug) ?? null;
  },
  ["wp-destination-by-slug"],
  { revalidate: 300, tags: ["destinations"] },
);

export const getDestinationCategories = unstable_cache(
  async (): Promise<{ countries: DestinationCountryTerm[]; cities: DestinationCityTerm[] }> => {
    const terms = await wpFetchSafe<WpTerm[]>(
      "/wp/v2/destination_category?per_page=100&hide_empty=false",
      { next: { revalidate: 300 } },
    );
    if (!terms || terms.length === 0) return { countries: [], cities: [] };

    const countries: DestinationCountryTerm[] = terms
      .filter((t) => t.parent === 0)
      .map((t) => ({
        id: t.id, name: t.name, slug: t.slug,
        image: t.ns_images?.image || t.ns_images?.banner || PLACEHOLDER,
        banner: t.ns_images?.banner || t.ns_images?.image || "",
        description: t.description || "", count: t.count || 0, cities: [],
      }));

    const cities: DestinationCityTerm[] = terms
      .filter((t) => t.parent > 0)
      .map((t) => ({
        id: t.id, countryId: t.parent, name: t.name, slug: t.slug,
        image: t.ns_images?.image || PLACEHOLDER, banner: t.ns_images?.banner || "", description: t.description || "", count: t.count || 0,
      }));

    countries.forEach((c) => { c.cities = cities.filter((ci) => ci.countryId === c.id); });
    return { countries, cities };
  },
  ["destination-categories-wp"],
  { revalidate: 300, tags: ["destination-categories"] },
);

export function pickSimilarDestinations(dest: Destination, all: Destination[], limit = 3): Destination[] {
  return all
    .filter((d) => d.id !== dest.id && (d.city === dest.city || d.country === dest.country || d.type === dest.type))
    .slice(0, limit);
}

export function pickRegionDestinations(dest: Destination, all: Destination[], limit = 30): Destination[] {
  const valid = (d: Destination) =>
    d.coordinates.lat !== 0 && d.coordinates.lng !== 0 && d.slug !== dest.slug;
  const sameCity = all.filter((d) => valid(d) && d.city === dest.city);
  const sameCountry = all.filter((d) => valid(d) && d.country === dest.country);
  return (sameCity.length >= 2 ? sameCity : sameCountry).slice(0, limit);
}