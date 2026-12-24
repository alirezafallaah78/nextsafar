/* ═══════════════════════════════════════════════════════════
   تایپ‌های راهنمای سفر (travelguide)
   قرارداد مشابه هتل/مقصد: کشور و شهر از travelguide_category
═══════════════════════════════════════════════════════════ */

export interface Guide {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  /** تصویر شاخص پست — ممکن است خالی باشد */
  image: string | null;
  date: string | null;
  country_slug: string;
  country_name: string;
  city_slug: string;
  city_name: string;
  /** برچسب روی کارت: شهر ← کشور ← «راهنمای سفر» */
  category: string;
  /** زمان مطالعه فارسی، مثل «۵ دقیقه» */
  readTime: string;
  /** فقط در صفحه جزئیات پر می‌شود (لیستینگ سبک می‌ماند) */
  content?: string | null;
}

export interface GuideCityTerm {
  id: number;
  countryId: number;
  name: string;
  slug: string;
  image: string;
  count: number;
}

export interface GuideCountryTerm {
  id: number;
  name: string;
  slug: string;
  image: string;
  banner: string;
  description: string;
  count: number;
  cities: GuideCityTerm[];
}

export interface GuidesData {
  guides: Guide[];
}
