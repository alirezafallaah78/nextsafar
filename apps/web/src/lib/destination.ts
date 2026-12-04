import type { Destination } from "@/types/destination";

/** URL کانونیکال صفحه پست مقصد (سلسله‌مراتبی، مطابق لینک کارت‌ها) */
export function destinationUrl(d: Pick<Destination, "country" | "city" | "slug">): string {
  return `/destinations/${d.country}/${d.city}/${d.slug}`;
}