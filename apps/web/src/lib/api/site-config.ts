/* ═══ کانفیگ عمومی سایت از بک‌اند (عمومی/فوتر/هدر/حالت تعمیر/سئو) ═══ */
export interface SiteConfig {
  site: { name: string; nameEn: string; url: string; phone: string; email: string; address: string; tagline: string; language: string; currency: string; timezone: string };
  maintenance: { enabled: boolean; message: string };
  seo: { defaultTitle: string; titleTemplate: string; defaultDescription: string; defaultKeywords: string; ogImage: string; twitterHandle: string; googleAnalyticsId: string; googleSearchConsole: string; robotsTxt: string; sitemapEnabled: boolean };
}

export const SITE_FALLBACK: SiteConfig = {
  site: { name: "سفر بعدی ایرانیان", nameEn: "Next Safar Iranian", url: "https://nextsafar.com", phone: "021-8280 1754", email: "info@nextsafar.com", address: "تهران، صادقیه، فلکه اول، مجتمع تجاری گلدیس", tagline: "رزرو پرواز، هتل و تور با پشتیبانی ۲۴ ساعته؛ تجربه‌ای ساده، شفاف و مطمئن.", language: "fa", currency: "IRR", timezone: "Asia/Tehran" },
  maintenance: { enabled: false, message: "سایت در حال بروزرسانی است؛ به‌زودی برمی‌گردیم." },
  seo: { defaultTitle: "سفر بعدی | رزرو هتل، تور، ویزا و بلیط", titleTemplate: "%s | سفر بعدی ایرانیان", defaultDescription: "بهترین قیمت هتل، تور، ویزا و بلیط پرواز در سفر بعدی ایرانیان.", defaultKeywords: "هتل,تور,ویزا,بلیط پرواز,سفر,گردشگری", ogImage: "", twitterHandle: "", googleAnalyticsId: "", googleSearchConsole: "", robotsTxt: "", sitemapEnabled: true },
};

let cache: { ts: number; val: SiteConfig } | null = null;
const TTL = 30_000;
function coreBase(): string { return (process.env.CORE_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1").replace(/\/$/, ""); }

export async function getSiteConfig(): Promise<SiteConfig> {
  if (cache && Date.now() - cache.ts < TTL) return cache.val;
  try {
    const r = await fetch(`${coreBase()}/public/site-config`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!r.ok) throw new Error("bad_status");
    const d = await r.json();
    if (!d?.ok) throw new Error("bad_payload");
    const val: SiteConfig = {
      site: { ...SITE_FALLBACK.site, ...(d.site || {}) },
      maintenance: { ...SITE_FALLBACK.maintenance, ...(d.maintenance || {}) },
      seo: { ...SITE_FALLBACK.seo, ...(d.seo || {}) },
    };
    cache = { ts: Date.now(), val };
    return val;
  } catch { return cache?.val ?? SITE_FALLBACK; }
}
