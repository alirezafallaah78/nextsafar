export interface City {
  id: string;
  name: string;
  slug: string;
  image: string;
}

export interface Country {
  id: string;
  name: string;
  slug: string;
  image: string;
  cities: City[];
}

export interface HotelCoordinates {
  lat: number;
  lng: number;
}

export interface HotelNearLocation {
  type?: string;
  category?: string;
  post_id?: number;
  name?: string;
  coords?: string;
  distance_km?: string;
  distance_unit?: string;
  distance_hr?: string;
  walking_hr?: string;
}

export interface Hotel {
  id: number;
  title: string;
  title_en: string;
  slug: string;
  country: string;
  country_slug?: string;
  country_name?: string;
  city: string;
  city_slug?: string;
  city_name?: string;
  category?: string;
  stars: number;
  rating: number; // ۰ تا ۱۰
  reviews: number;
  image: string;
  gallery: string[];
  address: string;
  coordinates: HotelCoordinates;
  amenities: string[];
  amenities_extra?: string[];
  price_per_night: number;
  price_usd?: number;
  currency?: string;
  description: string;
  featured: boolean;
  checkin?: string;
  checkout?: string;
  phone?: string;
  website?: string;
  booking_link?: string;
  rating_points?: Record<string, number>;
  policies?: Record<string, string>;
  near_locations?: HotelNearLocation[];
  trip_types?: string[];
  custom_sections?: Array<{ select: string; textarea: string }>;
}

export interface HotelsData {
  countries?: Country[];
  hotels: Hotel[];
}