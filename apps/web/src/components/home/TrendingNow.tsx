import { getWpHotels } from "@/lib/api/hotels-wp";
import { getTours } from "@/lib/api/tours";
import { sortHotels } from "@/components/hotels/constants";
import type { ApiTour } from "@/types/tour";
import type { Hotel } from "@/types/hotel";
import TrendingClient from "./TrendingClient";

export default async function TrendingNow() {
  const [allHotels, tours] = await Promise.all([
    getWpHotels().catch(() => [] as Hotel[]),
    getTours({ limit: 8 }),
  ]);

  /* همان داده و همان ترتیب «پیشنهادی» صفحهٔ هتل‌ها (?sort=popular&view=grid) */
  const hotels: Hotel[] = sortHotels(allHotels, "popular").slice(0, 8);
  const tourItems: ApiTour[] = tours.filter((t) => t.title).slice(0, 8);

  if (!hotels.length && !tourItems.length) return null;

  return (
    <section className="ns-container py-8 md:py-12">
      <TrendingClient hotels={hotels} tours={tourItems} now={Date.now()} />
    </section>
  );
}
