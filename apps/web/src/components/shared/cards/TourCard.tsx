"use client";

import Link from "next/link";
import Image from "next/image";
import { Clock, Calendar, Backpack } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import type { Tour } from "@/types/destination";

/* حفظ سازگاری: index.ts و TrendingClient این نام‌ها را import می‌کنند */
export { default as TourCategoryCard } from "./TourCategoryCard";
export { default as TourPackageCard } from "./TourPackageCard";

interface TourCardProps {
  tour: Tour;
  href?: string;
  sizes?: string;
  className?: string;
}

/* ═══ کارت واحد تورِ منفرد — در RelatedTours / tours / هر جای دیگر ═══ */
export default function TourCard({
  tour,
  href,
  sizes = "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw",
  className = "",
}: TourCardProps) {
  return (
    <Link
      href={href ?? `/tours/${tour.slug}`}
      className={`group rounded-[10px] md:rounded-lg overflow-hidden border border-border hover:border-tour hover:shadow-card-hover transition-all duration-500 bg-white flex flex-col ${className}`}
    >
      <div className="relative aspect-[4/3] bg-bg-sec overflow-hidden">
        {tour.image ? (
          <Image
            src={tour.image}
            alt={tour.title}
            fill
            sizes={sizes}
            className="object-cover group-hover:scale-105 transition-transform duration-700"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-tour/20 to-primary/10">
            <Backpack className="w-12 h-12 text-tour/40" />
          </div>
        )}
        <span className="absolute top-2 start-2 px-2 py-0.5 rounded-md bg-tour text-white text-[10px] font-bold">
          {tour.category}
        </span>
        {tour.featured && (
          <span className="absolute top-2 end-2 px-2 py-0.5 rounded-md bg-warning text-white text-[10px] font-bold">
            ویژه
          </span>
        )}
      </div>

      <div className="p-3 flex flex-col flex-1">
        <h3 className="text-xs md:text-sm font-extrabold text-text-strong line-clamp-2 mb-2 min-h-[2.5em] group-hover:text-tour transition-colors">
          {tour.title}
        </h3>
        <div className="flex items-center gap-3 text-[10px] text-text-muted mb-2">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {faDigits(tour.duration_days ?? 0)} روز
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {tour.difficulty}
          </span>
        </div>
        <div className="mt-auto flex items-baseline gap-1 pt-2 border-t border-border/50">
          <span className="text-base font-black text-tour">
            {faDigits((tour.price ?? 0).toLocaleString())}
          </span>
          <span className="text-[10px] text-text-muted">{tour.price_unit}</span>
        </div>
      </div>
    </Link>
  );
}