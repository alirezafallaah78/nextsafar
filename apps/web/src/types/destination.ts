export interface Destination {
  id: number;
  title: string;
  title_en?: string;
  slug: string;
  country: string;
  country_slug?: string;
  country_name?: string;
  city: string;
  city_slug?: string;
  city_name?: string;
  type: string;
  type_raw?: string;
  image: string;
  gallery?: string[];
  description: string;
  rating: number; // ۰ تا ۱۰
  reviews: number;
  duration: string;
  duration_hours?: number;
  price_level: string;
  entrance_fee?: string;
  best_season: string[];
  activities: string[];
  highlights: string[];
  coordinates: { lat: number; lng: number };
  opening_hours?: string;
  address: string;
  featured?: boolean;
  phone?: string;
  website?: string;
  wikipedia?: string;
  facilities?: string;
  accessibility?: string;
  more_desc?: string;
  structural?: Record<string, string>;
  work_time?: Record<string, Array<{ from: string; to: string }>>;
}

export interface Tour {
  id: number;
  title: string;
  slug: string;
  destination_country: string;
  destination_city: string;
  related_destinations?: string[];
  image: string;
  duration_days: number;
  price: number;
  price_unit: string;
  category: string;
  difficulty: string;
  includes: string[];
  description: string;
  rating: number;
  reviews: number;
  featured?: boolean;
}

export interface DestinationsData {
  destinations: Destination[];
}

export interface ToursData {
  tours: Tour[];
}