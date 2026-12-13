import type { Destination } from "@/types/destination";

/** URL صفحه پست مقصد — فلت، دقیقاً مطابق ساختار هتل (/hotels/{slug}) */
export function destinationUrl(d: Pick<Destination, "slug">): string {
  return `/destinations/${d.slug}`;
}