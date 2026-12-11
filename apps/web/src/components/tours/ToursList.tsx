"use client";

import Link from "next/link";
import Image from "next/image";
import { MapPin, Calendar, Clock, Plane } from "lucide-react";
import type { Tour } from "@/lib/api/tours";
import { faDigits } from "@/lib/api/hotels";

interface Props {
  tours: Tour[];
}

export default function ToursList({ tours }: Props) {
  if (tours.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-sm text-text-muted">توری یافت نشد</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
      {tours.map((tour) => (
        <Link
          key={tour.id}
          href={`/tours/${tour.slug}`}
          className="group rounded-[10px] md:rounded-lg border border-border bg-white overflow-hidden hover:border-tour hover:shadow-card-hover transition-all duration-500 flex flex-col"
        >
          <div className="relative aspect-[16/10] bg-bg-sec overflow-hidden">
            <Image
              src={tour.image}
              alt={tour.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
            {tour.category && (
              <span className="absolute top-2 right-2 px-2 py-1 rounded-md bg-white/95 backdrop-blur text-[10px] font-bold text-tour">
                {tour.category}
              </span>
            )}
            {tour.destinationName && (
              <span className="absolute top-2 left-2 px-2 py-1 rounded-md bg-black/60 backdrop-blur text-[10px] font-bold text-white flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {tour.destinationName}
              </span>
            )}
          </div>

          <div className="p-4 flex flex-col gap-3 min-w-0 flex-1">
            <h3 className="text-sm md:text-base font-extrabold text-text-strong line-clamp-2 group-hover:text-tour transition-colors">
              {tour.title}
            </h3>

            <div className="flex items-center gap-2 text-[11px] text-text-muted">
              {tour.durationDays > 0 && (
                <span className="flex items-center gap-1 px-2 py-1 rounded-md bg-bg-sec">
                  <Clock className="w-3 h-3" />
                  {faDigits(tour.durationDays)} روز
                  {tour.durationNights > 0 && ` / ${faDigits(tour.durationNights)} شب`}
                </span>
              )}
              {tour.transportType && (
                <span className="flex items-center gap-1 px-2 py-1 rounded-md bg-bg-sec">
                  <Plane className="w-3 h-3" />
                  {tour.transportType}
                </span>
              )}
            </div>

            {tour.nextDate && (
              <div className="text-[11px] text-text-muted flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>شروع از: </span>
                <span className="font-bold text-text-strong">
                  {new Date(tour.nextDate).toLocaleDateString("fa-IR")}
                </span>
              </div>
            )}

            <div className="mt-auto pt-3 border-t border-border/60 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[10px] text-text-muted">قیمت از</div>
                <div className="text-sm md:text-base font-black text-tour truncate">
                  {tour.priceFormatted}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-tour/10 text-tour text-[11px] font-bold group-hover:bg-tour group-hover:text-white transition shrink-0">
                مشاهده
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}