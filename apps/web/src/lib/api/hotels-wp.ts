/**
 * لایه داده هتل — فقط وردپرس (بدون mock)
 * قرارداد: فیلدهای ns_meta / ns_gallery / ns_terms پلاگین (class-hotel-rest.php)
 */
import { unstable_cache } from "next/cache";
import { wpFetchSafe } from "./fetch-safe";
import { getFeaturedImage } from "./wordpress";
import type { Hotel, HotelNearLocation } from "@/types/hotel";

const PLACEHOLDER = "/images/placeholder.svg";

interface NsTermRef {
  id: number;
  name: string;
  slug: string;
}

interface NsMeta {
  stars?: number;
  rating?: number;
  reviews?: number;
  rating_points?: Record<string, number>;
  price_usd?: number;
  currency?: string;
  checkin?: string;
  checkout?: string;
  phone?: string;
  website?: string;
  booking_link?: string;
  address?: string;
  name_en?: string;
  city_en?: string;
  country_en?: string;
  lat?: number;
  lng?: number;
  hotel_type?: string;
  amenities?: string[];
  amenities_extra?: string[];
  policies?: Record<string, string>;
  near_locations?: HotelNearLocation[];
  trip_types?: string[];
  custom_sections?: Array<{ select: string; textarea: string }>;
  featured?: boolean;
}

interface WpHotelPost {
  id: number;
  slug: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  featured_image?: { url?: string } | null;
  featured?: boolean;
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

export interface HotelCityTerm {
  id: number;
  countryId: number;
  name: string;
  slug: string;
  image: string;
  banner: string;
  description: string;
  count: number;
}

export interface HotelCountryTerm {
  id: number;
  name: string;
  slug: string;
  image: string;
  banner: string;
  description: string;
  count: number;
  cities: HotelCityTerm[];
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

/* ═══ Mapper: پست WP → Hotel ═══ */
export function mapWpHotel(post: WpHotelPost): Hotel {
  const ns = post.ns_meta ?? {};
  const countrySlug = post.ns_terms?.country?.slug || slugify(ns.country_en || "");
  const citySlug = post.ns_terms?.city?.slug || slugify(ns.city_en || "");

  // قیمت در WP دلاری است؛ فقط با نرخ تومانِ تنظیم‌شده نمایش داده می‌شود
  const usdRate = Number(process.env.USD_TO_TOMAN || 0);
  if (!usdRate && ns.price_usd) {
    console.warn("[hotels-wp] USD_TO_TOMAN تنظیم نشده — قیمت تومان صفر نمایش داده می‌شود.");
  }
  const price = ns.price_usd && usdRate > 0 ? Math.round(ns.price_usd * usdRate) : 0;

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
    category: ns.hotel_type || "",
    stars: Number(ns.stars || 0),
    rating: Number(ns.rating || 0),
    reviews: Number(ns.reviews || 0),
    image: post.featured_image?.url || getFeaturedImage(post),
    gallery: (post.ns_gallery ?? []).map((g) => g.url),
    address: ns.address || "",
    coordinates: { lat: Number(ns.lat || 0), lng: Number(ns.lng || 0) },
    amenities: ns.amenities ?? [],
    amenities_extra: ns.amenities_extra ?? [],
    price_per_night: price,
    price_usd: ns.price_usd || 0,
    currency: ns.currency || "USD",
    description: stripHtml(post.excerpt?.rendered) || stripHtml(post.content?.rendered),
    featured: Boolean(post.featured ?? ns.featured),
    checkin: ns.checkin || "",
    checkout: ns.checkout || "",
    phone: ns.phone || "",
    website: ns.website || "",
    booking_link: ns.booking_link || "",
    rating_points: ns.rating_points,
    policies: ns.policies,
    near_locations: ns.near_locations,
    trip_types: ns.trip_types ?? [],
    custom_sections: ns.custom_sections,
  };
}

/* ═══ دریافت همه هتل‌ها (صفحه‌بندی WP) ═══ */
async function fetchWpHotelPage(page: number): Promise<WpHotelPost[] | null> {
  return wpFetchSafe<WpHotelPost[]>(`/wp/v2/hotel?per_page=100&page=${page}&_embed=1`, {
    next: { revalidate: 300, tags: ["hotels"] },
  });
}

/** صفحه‌ی اول ترتیبی، بقیه موازی */
async function fetchAllWpHotelPosts(): Promise<WpHotelPost[]> {
  const maxPages = Math.max(1, Number(process.env.WP_HOTELS_MAX_PAGES || 10));
  const first = await fetchWpHotelPage(1);
  if (!first) return [];
  const all: WpHotelPost[] = [...first];
  if (first.length < 100) return all;
  const rest = await Promise.all(
    Array.from({ length: maxPages - 1 }, (_, i) => fetchWpHotelPage(i + 2)),
  );
  for (const batch of rest) {
    if (!batch || batch.length === 0) break;
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

export const getWpHotels = unstable_cache(
  async (): Promise<Hotel[]> => {
    const posts = await fetchAllWpHotelPosts();
    return posts.map(mapWpHotel);
  },
  ["wp-hotels-all"],
  { revalidate: 300, tags: ["hotels"] },
);

export const getWpHotelBySlug = unstable_cache(
  async (slug: string): Promise<Hotel | null> => {
    const posts = await wpFetchSafe<WpHotelPost[]>(
      `/wp/v2/hotel?slug=${encodeURIComponent(slug)}&_embed=1`,
      { next: { revalidate: 300 } },
    );
    if (posts && posts.length > 0) return mapWpHotel(posts[0]);
    const all = await getWpHotels();
    return all.find((h) => h.slug === slug) ?? null;
  },
  ["wp-hotel-by-slug"],
  { revalidate: 300, tags: ["hotels"] },
);

/* ═══ دسته‌بندی کشور/شهر از hotel_category ═══ */
export const getHotelCategories = unstable_cache(
  async (): Promise<{ countries: HotelCountryTerm[]; cities: HotelCityTerm[] }> => {
    const terms = await wpFetchSafe<WpTerm[]>(
      "/wp/v2/hotel_category?per_page=100&hide_empty=false",
      { next: { revalidate: 300 } },
    );
    if (!terms || terms.length === 0) return { countries: [], cities: [] };

    const countries: HotelCountryTerm[] = terms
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

    const cities: HotelCityTerm[] = terms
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
  ["hotel-categories-wp"],
  { revalidate: 300, tags: ["hotel-categories"] },
);

/* ═══ هلپرهای انتخاب ═══ */
export function pickSimilarHotels(hotel: Hotel, all: Hotel[], limit = 3): Hotel[] {
  return all
    .filter((h) => h.id !== hotel.id && (h.city === hotel.city || h.country === hotel.country))
    .slice(0, limit);
}

export function pickRegionHotels(hotel: Hotel, all: Hotel[], limit = 30): Hotel[] {
  const valid = (h: Hotel) =>
    h.coordinates.lat !== 0 && h.coordinates.lng !== 0 && h.slug !== hotel.slug;
  const sameCity = all.filter((h) => valid(h) && h.city === hotel.city);
  const sameCountry = all.filter((h) => valid(h) && h.country === hotel.country);
  const pool = sameCity.length >= 2 ? sameCity : sameCountry;
  return pool.slice(0, limit);
}