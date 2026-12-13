export interface Destination {
  id: number | string;
  title: string;
  title_en?: string;
  slug: string;
  destination_country: string;
  destination_city: string;
  image: string;
  duration_days: number;
  duration_nights?: number;
  transport_type?: string;
  price: number;
  price_unit: string;
  category: string;
  difficulty?: string;
  includes: string[];
  description: string;
  rating: number;
  reviews: number;
  featured?: boolean;
}

export interface DestinationsData {
  destinations: Destination[];
}