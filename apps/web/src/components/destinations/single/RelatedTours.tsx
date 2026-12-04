"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TourCard } from "@/components/shared/cards";
import toursData from "@/data/tours.json";
import type { Destination, Tour } from "@/types/destination";

interface Props {
  destination: Destination;
}

export default function RelatedTours({ destination }: Props) {
  const relatedTours = (toursData.tours as Tour[])
    .filter((t) => {
      if (t.related_destinations?.includes(destination.slug)) return true;
      if (t.destination_city === destination.city && t.destination_country === destination.country) return true;
      if (t.destination_country === destination.country) return true;
      return false;
    })
    .slice(0, 4);

  if (relatedTours.length === 0) return null;

  return (
    <section className="mt-8 md:mt-12">
      <div className="flex items-center justify-between gap-3 mb-5 md:mb-6">
        <div className="min-w-0">
          <h2 className="ns-section-title !mb-1">تورهای مرتبط</h2>
          <p className="text-xs md:text-sm text-text-muted">
            تورهای پیشنهادی مرتبط با {destination.title}
          </p>
        </div>
        <Link
          href="/tours"
          className="flex items-center gap-1.5 shrink-0 whitespace-nowrap px-3 py-1.5 md:px-4 md:py-2 rounded-[10px] md:rounded-md border border-border bg-white text-[11px] md:text-xs font-bold text-text-muted hover:border-primary hover:text-primary-dark hover:bg-primary-lightest/30 transition"
        >
          مشاهده همه
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
        </Link>
      </div>

      {/* موبایل: کاروسل / دسکتاپ: گرید — همان کارت واحد */}
      <div className="ns-bleed-x flex gap-3 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-4 md:overflow-visible md:pb-0">
        {relatedTours.map((tour) => (
          <TourCard
            key={tour.id}
            tour={tour}
            className="w-[260px] shrink-0 snap-start md:w-auto"
            sizes="(max-width: 768px) 260px, 25vw"
          />
        ))}
      </div>
    </section>
  );
}