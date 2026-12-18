import type { MetadataRoute } from "next";
import { getTours } from "@/lib/api/tours";
import { getWpHotels } from "@/lib/api/hotels-wp";
import { getWpDestinations } from "@/lib/api/destinations-wp";

export const revalidate = 3600;
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statics = ["", "/tours", "/hotels", "/destinations", "/visas", "/flights", "/ai-trip", "/about-us", "/contact-us", "/terms", "/privacy"];
  const out: MetadataRoute.Sitemap = statics.map((p) => ({
    url: `${SITE}${p}`, lastModified: new Date(), changeFrequency: "daily", priority: p === "" ? 1 : 0.7,
  }));
  const safe = async <T,>(fn: () => Promise<T[]>): Promise<T[]> => { try { return await fn(); } catch { return []; } };
  const [tours, hotels, destinations] = await Promise.all([
    safe(() => getTours({ limit: 100 })),
    safe(() => getWpHotels()),
    safe(() => getWpDestinations()),
  ]);
  for (const t of tours) out.push({ url: `${SITE}/tours/${t.slug}`, changeFrequency: "daily", priority: 0.8 });
  for (const h of hotels) out.push({ url: `${SITE}/hotels/${h.slug}`, changeFrequency: "weekly", priority: 0.6 });
  for (const d of destinations) out.push({ url: `${SITE}/destinations/${d.slug}`, changeFrequency: "weekly", priority: 0.6 });
  return out;
}
