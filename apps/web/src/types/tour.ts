/**
 * تایپ‌های تور بر اساس مدل بک‌اند NestJS (Prisma)
 * این تایپ‌ها مستقیماً با خروجی /api/v1/tours سازگار هستند.
 */

export interface ApiTourCategory {
  name: string;
  slug: string;
}

export interface ApiTourDestination {
  name: string;
  slug: string;
}

export interface ApiTourDate {
  id: string;
  startDate: string;      // ISO date
  endDate: string;
  adultPrice: number;
  childPrice: number;
  infantPrice: number;
  singlePrice?: number | null;
  totalCapacity: number;
  remainingCapacity: number;
  status: string;         // ACTIVE | ...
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

export interface ApiTourHotel {
  id: string;
  slug: string;
  name: string;
  featuredImage?: string | null;
}

export interface ApiTourHotelRelation {
  id: string;
  hotel: ApiTourHotel;
  relationType: string;   // MAIN | ...
  priority: number;
  notes?: string | null;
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
  category?: ApiTourCategory | null;
  destination?: ApiTourDestination | null;
  dates?: ApiTourDate[];
  itineraries?: ApiTourItinerary[];
  services?: ApiTourService[];
  hotelRelations?: ApiTourHotelRelation[];
}

export interface ApiToursResponse {
  success: boolean;
  data: ApiTour[];
  meta?: { page: number; per_page: number; total: number; total_pages: number };
}