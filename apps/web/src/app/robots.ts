import type { MetadataRoute } from "next";

import { SITE_URL as SITE } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/account/", "/test-backend", "/search", "/hotels/search"] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
