import { getSiteConfig } from "@/lib/api/site-config";
import { SITE_URL } from "@/lib/site-url";

export async function GET() {
  const cfg = await getSiteConfig();
  const custom = (cfg.seo?.robotsTxt || "").trim();
  const body = custom || `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /account/\nDisallow: /search\nDisallow: /hotels/search\nDisallow: /maintenance\n\nSitemap: ${SITE_URL}/sitemap.xml\nHost: ${SITE_URL}\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
