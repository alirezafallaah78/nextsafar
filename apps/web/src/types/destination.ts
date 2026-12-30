/** مقصد گردشگری — دقیقاً مطابق mapWpDestination() در lib/api/destinations-wp.ts */
export interface Destination {
  id: number | string;
  title: string;
  title_en?: string;
  slug: string;

  country: string;
  country_slug: string;
  country_name: string;
  city: string;
  city_slug: string;
  city_name: string;

  type: string;
  type_raw?: string;
  image: string;
  gallery: string[];
  description: string;
  rating: number;
  reviews: number;

  duration: string;
  price_level: string;
  entrance_fee: string;
  best_season: string[];
  activities: string[];
  highlights: string[];
  coordinates: { lat: number; lng: number };

  opening_hours: string;
  address: string;
  featured?: boolean;
  phone: string;
  website: string;
  wikipedia?: string;
  facilities: string;
  accessibility: string;
  more_desc: string;
  structural?: Record<string, string>;
  work_time?: Record<string, Array<{ from: string; to: string }>>;

  /* فیلدهای داده‌ی استاتیک/قدیمی (اختیاری) */
  destination_country?: string;
  destination_city?: string;
  duration_days?: number;
  duration_nights?: number;
  transport_type?: string;
  price?: number;
  price_unit?: string;
  category?: string;
  difficulty?: string;
  includes?: string[];
}

export interface DestinationsData {
  destinations: Destination[];
}

/** تورِ نمایشی در صفحات مقصد (کارت‌ها و تورهای مرتبط) */
export interface Tour {
  id?: number | string;
  title: string;
  slug: string;
  label?: string;
  image?: string | null;
  category?: string;
  difficulty?: string;
  duration_days?: number | null;
  duration_nights?: number | null;
  price?: number;
  price_unit?: string;
  featured?: boolean;
  description?: string;
  destination?: string;
  transport_type?: string;
  destination_city?: string;
  destination_country?: string;
  related_destinations?: string[];
}
