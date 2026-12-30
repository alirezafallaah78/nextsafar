"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TourGridCard } from "@/components/tours/explorer/TourCard";
import type { Destination } from "@/types/destination";
import type { ApiTour } from "@/types/tour";

interface Props { destination: Destination; tours?: ApiTour[]; }

export default function RelatedTours({ destination, tours = [] }: Props) {
  const related = tours
    .filter((t) => {
      const dn = t.destination?.name || "";
      return dn === destination.title || dn === destination.city || dn === destination.country;
    })
    .slice(0, 4);
  const list = related.length ? related : tours.slice(0, 4);
  if (!list.length) return null;
  return (
    <section className="mt-8 md:mt-12">
      <div className="mb-5 flex items-center justify-between gap-3 md:mb-6">
        <div className="min-w-0">
          <h2 className="ns-section-title !mb-1">تورهای مرتبط</h2>
          <p className="text-xs text-text-muted md:text-sm">تورهای پیشنهادی مرتبط با {destination.title}</p>
        </div>
        <Link href="/tours" className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-white px-3 py-2 text-[12px] font-bold text-text-muted transition hover:border-primary hover:bg-primary-lightest/30 hover:text-primary-dark md:px-4">
          مشاهده همه<ArrowLeft className="h-3.5 w-3.5 shrink-0" />
        </Link>
      </div>
      <div className="ns-bleed-x flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scrollbar-hide md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:pb-0 lg:grid-cols-4">
        {list.map((tour, i) => (
          <TourGridCard key={tour.id} t={tour} i={i} className="w-[280px] shrink-0 snap-start md:w-auto" />
        ))}
      </div>
    </section>
  );
}
