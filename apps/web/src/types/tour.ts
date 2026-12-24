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
  adjustments?: ApiDateAdjustment[];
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
  tourKind?: "SINGLE" | "COMBINED" | "CRUISE" | "TRAIN" | string | null;
  vehicle?: ApiTourVehicle | null;
  vehicleNights?: number | null;
  cruiseSegments?: ApiTourSegment[];
  places?: ApiTourPlace[];
  hotelPackages?: ApiTourHotelPackage[];
  cabinCategories?: ApiTourCabinCategory[];
}

export interface ApiDateAdjustment {
  id?: string;
  relationId?: string | null;
  packageId?: string | null;
  cabinId?: string | null;
  segmentId?: string | null;
  currency: string;
  rateType: string;
  delta: number;
}

export interface ApiRatePrice {
  id?: string;
  currency: string;
  doublePrice?: number;
  singlePrice?: number;
  extraBedPrice?: number;
  childNoBedPrice?: number;
  infantPrice?: number;
}

export interface ApiTourVehicle {
  id: string;
  name: string;
  slug?: string;
  kind?: string;
  operator?: string | null;
  stars?: number | null;
  capacity?: number | null;
  featuredImage?: string | null;
}

export interface ApiTourSegment {
  id: string;
  kind: string;
  priority?: number;
  label?: string | null;
  nights: number;
  originText?: string | null;
  destinationText?: string | null;
  roundTrip?: boolean;
  prices?: ApiRatePrice[];
}

export interface ApiTourPlace {
  id: string;
  index: number;
  nights: number;
  label?: string | null;
  destination?: ApiTourDestination | null;
}

export interface ApiTourHotelPackageItem {
  id?: string;
  placeIndex?: number;
  hotelId?: string;
  hotel?: ApiTourHotel;
  place?: ApiTourPlace;
}

export interface ApiTourHotelPackage {
  id: string;
  priority?: number;
  label?: string | null;
  prices?: ApiRatePrice[];
  items?: ApiTourHotelPackageItem[];
}

export interface ApiTourCabinCategory {
  id: string;
  name: string;
  code?: string | null;
  category?: string;
  maxOccupancy?: number | null;
  description?: string | null;
  sortOrder?: number;
  prices?: ApiRatePrice[];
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
  nights?: number;
  notes?: string | null;
  prices?: ApiRatePrice[];
  hotel: ApiTourHotel;
}