import type { MetadataRoute } from "next";
import { getTours } from "@/lib/api/tours";
import { getWpHotels } from "@/lib/api/hotels-wp";
import { getWpDestinations } from "@/lib/api/destinations-wp";
import { listCmsPages } from "@/lib/api/pages";

export const revalidate = 3600;
import { SITE_URL as SITE } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { getSiteConfig } = await import("@/lib/api/site-config");
  const __cfg = await getSiteConfig();
  if (__cfg.seo && __cfg.seo.sitemapEnabled === false) return [];
  const statics = ["", "/tours", "/hotels", "/destinations", "/visas", "/flights", "/ai-trip", "/about-us", "/contact-us", "/terms", "/privacy", "/magazine", "/magazine/guide", "/magazine/news"];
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
  const { getWpGuides } = await import("@/lib/api/guides-wp");
  const guides = await safe(() => getWpGuides());
  for (const g of guides) out.push({ url: `${SITE}/magazine/guide/${g.slug}`, changeFrequency: "weekly", priority: 0.6 });
  /* صفحات ساخته‌شده در ادمین (CMS) به sitemap اضافه می‌شوند */
  const cms = await safe(() => listCmsPages());
  const staticSet = new Set(statics.map((p) => `${SITE}${p}`));
  for (const p of cms) {
    const url = `${SITE}/${p.slug}`;
    if (staticSet.has(url)) continue;
    out.push({ url, lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(), changeFrequency: "monthly", priority: 0.6 });
  }

  /* ✅ اخبار گردشگری: تک‌تک خبرها + آرشیو دسته‌ها */
  const { getNewsSitemapEntries, getNewsCategories } = await import("@/lib/api/news-wp");
  const news = await safe(() => getNewsSitemapEntries());
  for (const n of news) {
    out.push({
      url: `${SITE}/magazine/news/${n.slug}`,
      lastModified: n.modified ? new Date(n.modified) : new Date(),
      changeFrequency: "daily",
      priority: 0.7,
    });
  }
  const newsCats = await safe(() => getNewsCategories());
  for (const c of newsCats) {
    out.push({ url: `${SITE}/magazine/news/category/${c.slug}`, changeFrequency: "daily", priority: 0.5 });
  }
  return out;
}
