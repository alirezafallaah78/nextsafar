"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import { MapPin, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";
import { hotelRate } from "@/lib/pricing/tour-rates";
import { TourCta } from "@/components/tours/ui/buttons";
import TourRateTable from "./TourRateTable";
import type { ApiTour, ApiTourHotelRelation, ApiTourDate, ApiTourHotel } from "@/types/tour";

function hotelImages(h: ApiTourHotel): string[] {
  const g = Array.isArray(h.galleryImages)
    ? h.galleryImages.map((x) => (typeof x === "string" ? x : (x as { url?: string })?.url))
    : [];
  return [...new Set([h.featuredImage, ...g].filter((x): x is string => Boolean(x)))];
}

interface Props { tour: ApiTour; rel: ApiTourHotelRelation; date: ApiTourDate | undefined; }

export default function TourHotelCard({ tour, rel, date }: Props) {
  const h = rel.hotel;
  const images = hotelImages(h);
  const [idx, setIdx] = useState(0);
  const touchX = useRef(0);
  const next = (e?: React.MouseEvent) => { e?.preventDefault(); e?.stopPropagation(); if (images.length) setIdx((p) => (p + 1) % images.length); };
  const prev = (e?: React.MouseEvent) => { e?.preventDefault(); e?.stopPropagation(); if (images.length) setIdx((p) => (p - 1 + images.length) % images.length); };

  const primary = tour.primaryCurrency || "IRR";
  const currencies = [primary, ...(tour.secondaryCurrency ? [tour.secondaryCurrency] : [])];
  const currentImage = images[idx] || null;
  const dateLabel = date ? faDigits(formatJalaliDate(new Date(date.startDate))) : "";
  const bookHref = `/contact-us?tour=${encodeURIComponent(tour.slug)}&hotel=${encodeURIComponent(h.slug)}`
    + (date ? `&date=${encodeURIComponent(dateLabel)}` : "")
    + `&tourName=${encodeURIComponent(tour.title)}&hotelName=${encodeURIComponent(h.name)}`;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm transition-all duration-300 hover:border-primary/40 hover:shadow-md md:flex-row">
      <div className="relative w-full flex-shrink-0 overflow-hidden md:w-[234px] lg:w-[266px]"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const d = touchX.current - e.changedTouches[0].clientX; if (Math.abs(d) > 50) (d > 0 ? prev : next)(); }}>
        <div className="relative h-48 w-full bg-bg-sec md:h-full md:min-h-[210px]">
          {currentImage ? (
            <Image src={currentImage} alt={h.name} fill sizes="(max-width: 768px) 100vw, 266px" className="object-cover transition-all duration-500 group-hover:scale-105" priority={idx === 0} />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-text-subtle/40"><svg className="h-10 w-10" fill="currentColor" viewBox="0 0 24 24"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" /></svg></div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
          {images.length > 1 && (
            <>
              <button type="button" onClick={next} aria-label="عکس بعدی" className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-sm bg-white/95 text-text-strong shadow-md backdrop-blur opacity-0 transition-all group-hover:opacity-100 hover:bg-white"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={prev} aria-label="عکس قبلی" className="absolute start-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-sm bg-white/95 text-text-strong shadow-md backdrop-blur opacity-0 transition-all group-hover:opacity-100 hover:bg-white"><ChevronRight className="h-3.5 w-3.5" /></button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-2 py-0.5 text-[12px] font-bold tabular-nums text-white backdrop-blur">{faDigits(idx + 1)} / {faDigits(images.length)}</div>
            </>
          )}
          {h.stars ? (
            <span className="absolute start-2 top-2 inline-flex items-center gap-0.5 rounded-md bg-black/55 px-1.5 py-1 backdrop-blur">
              {Array.from({ length: Math.min(h.stars, 5) }).map((_, i) => <Star key={i} className="h-2.5 w-2.5 fill-warning text-warning" />)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 flex-1 text-[14px] font-extrabold leading-snug text-text-strong sm:text-[15px]">{h.name}</h3>
          {(h.city || h.country) && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-text-muted">
              <MapPin className="h-3 w-3 shrink-0 text-primary" /><span className="max-w-[130px] truncate">{[h.city, h.country].filter(Boolean).join("، ")}</span>
            </span>
          )}
        </div>
        <TourRateTable currencies={currencies} primary={primary} rate={(cur, k) => hotelRate(tour, rel, date, cur, k)} />
        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="text-[12px] text-text-subtle">نرخ‌ها برای تاریخ انتخاب‌شده</span>
          <TourCta href={bookHref} size="sm">درخواست رزرو این هتل</TourCta>
        </div>
      </div>
    </article>
  );
}
