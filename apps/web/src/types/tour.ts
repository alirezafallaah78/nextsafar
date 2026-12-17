/**
 * تایپ‌های تور بر اساس خروجی بک‌اند NestJS
 * API: GET /api/v1/tours
 * API: GET /api/v1/tours/:slug
 */

export interface ApiTourDate {
  id: string;
  startDate: string; // ISO date
  endDate: string;
  totalCapacity: number;
  remainingCapacity: number;
  adultPrice: number;
  childPrice: number;
  infantPrice: number;
  singlePrice?: number | null;
  status: string; // ACTIVE | ...
  computedPrices?: Record<string, { double?: number; single?: number; extraBed?: number; childNoBed?: number; infant?: number; adult?: number; child?: number }>;
}

export interface ApiTourService {
  name: string;
  description?: string | null;
  isIncluded: boolean;
}

export interface ApiTourItinerary {
  dayNumber: number;
  title: string;
  description: string;
  order: number;
}

export interface ApiTourDestination {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  banner?: string | null;
}

export interface ApiTourCategory {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  banner?: string | null;
}

export interface ApiTour {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  durationDays?: number | null;
  durationNights?: number | null;
  transportType?: string | null;
  images?: unknown;
  dates?: ApiTourDate[];
  itineraries?: ApiTourItinerary[];
  services?: ApiTourService[];
  destination?: ApiTourDestination | null;
  category?: ApiTourCategory | null;
  hotelRelations?: ApiTourHotelRelation[];
  primaryCurrency?: string;
  secondaryCurrency?: string | null;
  discounts?: Record<string, number>;
  fixedPrimaryRates?: Record<string, number> | null;
}

export interface ApiToursResponse {
  success: boolean;
  data: ApiTour[];
  meta?: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
  };
}

export interface ApiTourHotel {
  id: string;
  slug: string;
  name: string;
  nameEn?: string | null;
  city?: string | null;
  country?: string | null;
  stars?: number | null;
  rating?: number | null;
  reviewsCount?: number | null;
  featuredImage?: string | null;
  galleryImages?: unknown;
  shortDescription?: string | null;
  publishStatus?: string;
}

export interface ApiTourHotelRelation {
  id: string;
  relationType: string;
  priority: number;
  notes?: string | null;
  hotel: ApiTourHotel;
}