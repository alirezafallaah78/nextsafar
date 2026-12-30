export interface GuideSeo { title: string | null; description: string | null; ogImage: string | null; noindex: boolean }
export interface Guide {
  id: number; slug: string; title: string; excerpt: string; image: string | null;
  date: string | null; modified?: string | null;
  country_slug: string; country_name: string; city_slug: string; city_name: string;
  category: string; readTime: string;
  content?: string | null; seo?: GuideSeo | null; meta?: Record<string, string> | null;
  /** متاباکس «اطلاعات راهنمای سفر» از پلاگین (فقط فیلدهای پر) */
  guide_info?: Record<string, string> | null;
}
export interface GuideCityTerm { id: number; countryId: number; name: string; slug: string; image: string; banner: string; description: string; count: number }
export interface GuideCountryTerm { id: number; name: string; slug: string; image: string; banner: string; description: string; count: number; cities: GuideCityTerm[] }
export interface GuidesData { guides: Guide[] }
