"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import { MapPin, ChevronLeft, ChevronRight, BedDouble } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";
import { packageRate } from "@/lib/pricing/tour-rates";
import { TourCta } from "@/components/tours/ui/buttons";
import TourRateTable from "./TourRateTable";
import type { ApiTour, ApiTourHotelPackage, ApiTourHotelPackageItem, ApiTourDate, ApiTourHotel } from "@/types/tour";

function hotelImages(h?: ApiTourHotel): string[] {
  if (!h) return [];
  const g = Array.isArray(h.galleryImages) ? h.galleryImages.map((x) => (typeof x === "string" ? x : (x as { url?: string })?.url)) : [];
  return [h.featuredImage, ...g].filter((x): x is string => Boolean(x));
}
const placeIndex = (it: ApiTourHotelPackageItem) => it.place?.index ?? it.placeIndex ?? 0;

interface Props { tour: ApiTour; pkg: ApiTourHotelPackage; index: number; date: ApiTourDate | undefined; }

export default function TourPackageCard({ tour, pkg, index, date }: Props) {
  const items = [...(pkg.items ?? [])].sort((a, b) => placeIndex(a) - placeIndex(b));
  const images = [...new Set(items.flatMap((it) => hotelImages(it.hotel)))];
  const [idx, setIdx] = useState(0);
  const touchX = useRef(0);
  const next = (e?: React.MouseEvent) => { e?.preventDefault(); e?.stopPropagation(); if (images.length) setIdx((p) => (p + 1) % images.length); };
  const prev = (e?: React.MouseEvent) => { e?.preventDefault(); e?.stopPropagation(); if (images.length) setIdx((p) => (p - 1 + images.length) % images.length); };

  const primary = tour.primaryCurrency || "IRR";
  const currencies = [primary, ...(tour.secondaryCurrency ? [tour.secondaryCurrency] : [])];
  const currentImage = images[idx] || null;
  const title = pkg.label || `پکیج ${faDigits(index + 1)}`;
  const placeOf = (it: ApiTourHotelPackageItem) => tour.places?.find((p) => p.index === placeIndex(it));
  const dateLabel = date ? faDigits(formatJalaliDate(new Date(date.startDate))) : "";
  const bookHref = `/contact-us?tour=${encodeURIComponent(tour.slug)}&package=${encodeURIComponent(pkg.id)}`
    + `&hotelName=${encodeURIComponent(title)}${date ? `&date=${encodeURIComponent(dateLabel)}` : ""}&tourName=${encodeURIComponent(tour.title)}`;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm transition-all duration-300 hover:border-primary/40 hover:shadow-md md:flex-row">
      <div className="relative w-full flex-shrink-0 overflow-hidden md:w-[234px] lg:w-[266px]"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const d = touchX.current - e.changedTouches[0].clientX; if (Math.abs(d) > 50) (d > 0 ? prev : next)(); }}>
        <div className="relative h-48 w-full bg-bg-sec md:h-full md:min-h-[210px]">
          {currentImage ? (
            <Image src={currentImage} alt={title} fill sizes="(max-width: 768px) 100vw, 266px" className="object-cover transition-all duration-500 group-hover:scale-105" priority={idx === 0} />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-text-subtle/40"><BedDouble className="h-10 w-10" /></div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
          {images.length > 1 && (
            <>
              <button type="button" onClick={next} aria-label="عکس بعدی" className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-sm bg-white/95 text-text-strong shadow-md backdrop-blur opacity-0 transition-all group-hover:opacity-100 hover:bg-white"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={prev} aria-label="عکس قبلی" className="absolute start-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-sm bg-white/95 text-text-strong shadow-md backdrop-blur opacity-0 transition-all group-hover:opacity-100 hover:bg-white"><ChevronRight className="h-3.5 w-3.5" /></button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-2 py-0.5 text-[12px] font-bold tabular-nums text-white backdrop-blur">{faDigits(idx + 1)} / {faDigits(images.length)}</div>
            </>
          )}
          <span className="absolute start-2 top-2 rounded-md bg-black/55 px-2 py-1 text-[12px] font-black text-white backdrop-blur">{faDigits(items.length)} هتل</span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
        <h3 className="text-[14px] font-extrabold leading-snug text-text-strong sm:text-[15px]">{title}</h3>

        {/* مسیر هتل‌ها به‌ترتیب مکان */}
        <div className="space-y-1.5">
          {items.map((it, i) => {
            const pl = placeOf(it);
            const city = pl?.destination?.name || it.place?.label || pl?.label || "";
            const nights = pl?.nights ?? it.place?.nights ?? 0;
            return (
              <div key={it.id ?? i} className="flex items-center gap-2 text-[13px]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-tour/10 text-[12px] font-black text-tour">{faDigits(i + 1)}</span>
                <span className="min-w-0 flex-1 truncate font-bold text-text-strong">{it.hotel?.name || "هتل"}</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-text-muted">
                  {city && <><MapPin className="h-3 w-3 text-primary" />{city}</>}
                  {nights > 0 && <span className="text-text-subtle">• {faDigits(nights)} شب</span>}
                </span>
              </div>
            );
          })}
        </div>

        <TourRateTable currencies={currencies} primary={primary} rate={(cur, k) => packageRate(tour, pkg, date, cur, k)} />

        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="text-[12px] text-text-subtle">نرخ کل پکیج برای تاریخ انتخاب‌شده</span>
          <TourCta href={bookHref} size="sm">درخواست رزرو این پکیج</TourCta>
        </div>
      </div>
    </article>
  );
}
