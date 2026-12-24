import { NextRequest, NextResponse } from "next/server";
import { getSiteConfig } from "@/lib/api/site-config";

/* ═══ حالت تعمیر و نگهداری ═══
   اگر در ادمین فعال باشد، همهٔ صفحات به /maintenance rewrite می‌شوند.
   مسیرهای api / فایل‌های استاتیک / خودِ صفحهٔ تعمیر مستثنا هستند. */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/maintenance")) return NextResponse.next();
  try {
    const cfg = await getSiteConfig();
    if (cfg.maintenance.enabled) {
      const url = req.nextUrl.clone();
      url.pathname = "/maintenance";
      url.search = "";
      return NextResponse.rewrite(url);
    }
  } catch {
    /* fail-open: اگر بک‌اند در دسترس نبود، سایت عادی بالا می‌آید */
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg|images|fonts|robots.txt|sitemap.xml|.*\\..*).*)"],
};
