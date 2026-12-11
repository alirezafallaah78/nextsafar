import { unstable_cache } from "next/cache";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

interface ApiTourDate {
  id: string;
  startDate: string;
  endDate: string;
  totalCapacity: number;
  remainingCapacity: number;
  adultPrice: number;
  childPrice: number;
  infantPrice: number;
  status: string;
}

interface ApiDestination {
  id: string;
  name: string;
  slug: string;
}

interface ApiCategory {
  id: string;
  name: string;
  slug: string;
}

interface ApiTour {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  destination?: ApiDestination | null;
  category?: ApiCategory | null;
  durationDays?: number | null;
  durationNights?: number | null;
  transportType?: string | null;
  images?: unknown;
  dates?: ApiTourDate[];
}

export interface Tour {
  id: string;
  title: string;
  slug: string;
  description: string;
  destinationName: string;
  destinationSlug: string;
  category: string;
  categorySlug: string;
  durationDays: number;
  durationNights: number;
  transportType: string;
  image: string;
  gallery: string[];
  price: number;
  priceFormatted: string;
  nextDate?: string;
}

function formatPrice(price: number): string {
  return price.toLocaleString("fa-IR") + " تومان";
}

function extractImages(images: unknown): string[] {
  if (!Array.isArray(images)) return [];
  return images
    .map((img) => {
      if (typeof img === "string") return img;
      if (img && typeof img === "object") {
        return (img as { url?: string; src?: string }).url || (img as { src?: string }).src;
      }
      return "";
    })
    .filter(Boolean);
}

function mapApiTour(api: ApiTour): Tour {
  const gallery = extractImages(api.images);
  const activeDates = (api.dates || []).filter(
    (d) => d.status === "ACTIVE" && new Date(d.startDate) > new Date()
  );
  const nextDate = activeDates[0];
  const price = nextDate?.adultPrice || 0;

  return {
    id: api.id,
    title: api.title,
    slug: api.slug,
    description: api.description || "",
    destinationName: api.destination?.name || "",
    destinationSlug: api.destination?.slug || "",
    category: api.category?.name || "",
    categorySlug: api.category?.slug || "",
    durationDays: api.durationDays || 0,
    durationNights: api.durationNights || 0,
    transportType: api.transportType || "",
    image: gallery[0] || "/images/placeholder.jpg",
    gallery,
    price,
    priceFormatted: price > 0 ? formatPrice(price) : "استعلام قیمت",
    nextDate: nextDate?.startDate,
  };
}

/** دریافت لیست تورها از بک‌اند */
export const getTours = unstable_cache(
  async (): Promise<Tour[]> => {
    try {
      const res = await fetch(`${API_BASE}/tours?limit=100`, {
        next: { revalidate: 60 },
      });
      if (!res.ok) return [];
      const json = await res.json();
      if (!json.success || !Array.isArray(json.data)) return [];
      return json.data.map(mapApiTour);
    } catch (error) {
      console.error("Failed to fetch tours:", error);
      return [];
    }
  },
  ["tours-list"],
  { revalidate: 60, tags: ["tours"] }
);

/** دریافت یک تور بر اساس slug */
export const getTourBySlug = unstable_cache(
  async (slug: string): Promise<Tour | null> => {
    try {
      const res = await fetch(`${API_BASE}/tours/${slug}`, {
        next: { revalidate: 60 },
      });
      if (!res.ok) return null;
      const json = await res.json();
      if (!json.success || !json.data) return null;
      return mapApiTour(json.data);
    } catch (error) {
      console.error("Failed to fetch tour:", error);
      return null;
    }
  },
  ["tour-detail"],
  { revalidate: 60, tags: ["tours"] }
);