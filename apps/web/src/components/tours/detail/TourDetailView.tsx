"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { CalendarDays, Users, MapPin, ChevronLeft } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";
import { activeTourDates, tourHotelFromPrice, tourPackageFromPrice, finalRate, RATE_KEYS, type RateKey } from "@/lib/pricing/tour-rates";
import { extractTourImages } from "@/lib/api/tours";
import { CUR_LABEL } from "@/components/tours/explorer/theme";
import { TourChip } from "@/components/tours/ui/buttons";
import TabsNav from "@/components/shared/common/TabsNav";
import TourHotelCard from "./TourHotelCard";
import TourPackageCard from "./TourPackageCard";
import TourServices from "./TourServices";
import TourKindSections from "@/components/tours/TourKindSections";
import type { ApiTour, ApiTourDate } from "@/types/tour";

const RATE_LABEL: Record<RateKey, string> = {
  double: "دبل / نفر", single: "سینگل", extraBed: "تخت اضافه", childNoBed: "کودک بدون تخت", infant: "نوزاد",
};
const H2 = "text-lg font-extrabold text-text-strong md:text-xl";
const SCROLL_MT = "scroll-mt-[calc(var(--ns-header-offset)+70px)]";

function DateRateTable({ tour, date }: { tour: ApiTour; date: ApiTourDate | undefined }) {
  const currencies = [tour.primaryCurrency || "IRR", ...(tour.secondaryCurrency ? [tour.secondaryCurrency] : [])];
  const disc = (c: string) => Number(tour.discounts?.[c]) || 0;
  const keys = RATE_KEYS.filter((k) => currencies.some((c) => finalRate(date, c, k, disc(c)) > 0));
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-right text-[12px]">
        <thead>
          <tr className="bg-bg-sec text-text-muted">
            <th className="whitespace-nowrap px-3 py-2 text-[12px] font-black">ارز</th>
            {keys.map((k) => <th key={k} className="whitespace-nowrap px-3 py-2 text-[12px] font-black">{RATE_LABEL[k]}</th>)}
          </tr>
        </thead>
        <tbody>
          {currencies.map((cur) => (
            <tr key={cur} className="border-t border-border/50">
              <td className="whitespace-nowrap px-3 py-2 text-[12px] font-black text-primary">{CUR_LABEL[cur] || cur}</td>
              {keys.map((k) => (
                <td key={k} className="whitespace-nowrap px-3 py-2 text-[16px] font-bold tabular-nums text-text-strong">{faDigits(finalRate(date, cur, k, disc(cur)).toLocaleString("en-US"))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TourDetailView({ tour, now: initialNow }: { tour: ApiTour; now: number }) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => { const t = setTimeout(() => setNow(Date.now()), 0); return () => clearTimeout(t); }, []);
  const dates = useMemo(() => activeTourDates(tour, now), [tour, now]);
  const [dateId, setDateId] = useState<string | null>(null);
  const selectedDate = dates.find((d) => d.id === dateId) ?? dates[0];

  const images = extractTourImages(tour.images);
  const kind = tour.tourKind || "SINGLE";
  const isSingle = kind === "SINGLE";
  const isCombined = kind === "COMBINED";
  const packages = [...(tour.hotelPackages ?? [])].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
  const hotels = [...(tour.hotelRelations ?? [])].sort((a, b) => a.priority - b.priority);
  const primary = tour.primaryCurrency || "IRR";
  const disc = (c: string) => Number(tour.discounts?.[c]) || 0;
  const fromPrimary = isCombined && packages.length ? tourPackageFromPrice(tour, selectedDate, primary) : hotels.length ? tourHotelFromPrice(tour, selectedDate, primary) : finalRate(selectedDate, primary, "double", disc(primary));

  const tabs = useMemo(() => {
    const t: { id: string; label: string }[] = [{ id: "overview", label: "معرفی" }];
    if (dates.length) t.push({ id: "hotels", label: isCombined ? "پکیج‌ها و قیمت" : isSingle && hotels.length ? "هتل‌ها و قیمت" : "تاریخ و نرخ" });
    if (tour.itineraries?.length) t.push({ id: "itinerary", label: "برنامه سفر" });
    if (tour.services?.length) t.push({ id: "services", label: "خدمات" });
    if (images.length > 1) t.push({ id: "gallery", label: "گالری" });
    return t;
  }, [tour, dates.length, isSingle, hotels.length, images.length]);


  return (
    <div className="space-y-5 md:space-y-6">
      <TabsNav items={tabs} mode="scroll" sticky />

      <section id="overview" className={SCROLL_MT}>
        {tour.description && (
          <div className="rounded-2xl border border-border/60 bg-white p-5 shadow-sm md:p-6">
            <h2 className={`${H2} mb-3`}>درباره این تور</h2>
            <p className="whitespace-pre-line text-[14px] leading-8 text-text">{tour.description}</p>
          </div>
        )}
      </section>

      {dates.length > 0 && (
        <section id="hotels" className={`${SCROLL_MT} space-y-4`}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className={H2}>{isCombined ? "پکیج‌ها و قیمت‌ها" : isSingle && hotels.length ? "هتل‌ها و قیمت‌ها" : "تاریخ و نرخ‌ها"}</h2>
              <p className="mt-1 text-[13px] text-text-muted">
                {isCombined ? `${faDigits(packages.length)} پکیج ترکیبی — قیمت هر پکیج جداگانه` : hotels.length ? `${faDigits(hotels.length)} هتل برای این تور — قیمت هر هتل جداگانه` : "نرخ‌ها بر اساس تاریخ حرکت"}
              </p>
            </div>
            {fromPrimary > 0 && (
              <div className="rounded-xl border border-primary/20 bg-primary-lightest/40 px-4 py-2">
                <span className="block text-[12px] text-text-muted">شروع قیمت از</span>
                <span className="text-xl font-black tabular-nums text-primary">{faDigits(fromPrimary.toLocaleString("en-US"))} <span className="text-[12px] font-bold text-text-muted">{CUR_LABEL[primary]}</span></span>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border/60 bg-bg-sec/50 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-text-strong"><CalendarDays className="h-4 w-4 text-tour" /> تاریخ حرکت را انتخاب کنید</div>
            <div className="flex snap-x gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {dates.map((d) => (
                <TourChip key={d.id} active={d.id === selectedDate?.id} onClick={() => setDateId(d.id)} className="shrink-0 snap-start">
                  {faDigits(formatJalaliDate(new Date(d.startDate)))}
                </TourChip>
              ))}
            </div>
            {selectedDate && (
              <div className="mt-2 flex items-center gap-1.5 text-[12px] text-text-muted"><Users className="h-3.5 w-3.5" /> ظرفیت باقی‌مانده: {faDigits(selectedDate.remainingCapacity)} نفر</div>
            )}
          </div>

          {isCombined && (tour.places?.length ?? 0) > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-2 rounded-xl border border-border/60 bg-bg-sec/50 p-3">
              {[...(tour.places ?? [])].sort((a, b) => a.index - b.index).map((pl, i, arr) => (
                <span key={pl.id} className="inline-flex items-center gap-1.5 text-[13px] font-bold text-text-strong">
                  <MapPin className="h-3.5 w-3.5 text-tour" />{pl.destination?.name || pl.label || `مکان ${faDigits(pl.index)}`}
                  <span className="text-[12px] font-normal text-text-subtle">{faDigits(pl.nights)} شب</span>
                  {i < arr.length - 1 && <ChevronLeft className="h-3.5 w-3.5 text-text-subtle" />}
                </span>
              ))}
            </div>
          )}
          {isSingle && hotels.length > 0 ? (
            <div className="space-y-4">
              {hotels.map((rel) => <TourHotelCard key={rel.id} tour={tour} rel={rel} date={selectedDate} />)}
            </div>
          ) : isCombined && packages.length > 0 ? (
            <div className="space-y-4">
              {packages.map((pkg, i) => <TourPackageCard key={pkg.id} tour={tour} pkg={pkg} index={i} date={selectedDate} />)}
            </div>
          ) : kind !== "SINGLE" ? (
            <TourKindSections tour={tour} />
          ) : (
            <DateRateTable tour={tour} date={selectedDate} />
          )}
        </section>
      )}

      {tour.itineraries && tour.itineraries.length > 0 && (
        <section id="itinerary" className={SCROLL_MT}>
          <h2 className={`${H2} mb-5`}>برنامه سفر</h2>
          <div className="space-y-4">
            {tour.itineraries.map((it, i) => (
              <div key={it.dayNumber} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tour text-[14px] font-black text-white shadow-sm">{faDigits(it.dayNumber)}</span>
                  {i < tour.itineraries!.length - 1 && <span className="my-1 w-px flex-1 bg-border/70" />}
                </div>
                <div className="mb-1 flex-1 rounded-xl border border-border/60 bg-white p-4 shadow-sm">
                  <h3 className="text-[14px] font-bold text-text-strong">{it.title}</h3>
                  {it.description && <p className="mt-1 text-[13px] leading-6 text-text-muted">{it.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tour.services && tour.services.length > 0 && (
        <section id="services" className={SCROLL_MT}>
          <TourServices services={tour.services} />
        </section>
      )}

      {images.length > 1 && (
        <section id="gallery" className={SCROLL_MT}>
          <h2 className={`${H2} mb-5`}>گالری تصاویر</h2>
          {images.length >= 5 ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2">
              <div className="relative col-span-2 row-span-2 min-h-[200px] overflow-hidden rounded-2xl bg-bg-sec md:min-h-[300px]">
                <Image src={images[0]} alt={tour.title} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover transition-transform duration-500 hover:scale-105" />
              </div>
              {images.slice(1, 5).map((img, i) => (
                <div key={i} className="relative min-h-[100px] overflow-hidden rounded-2xl bg-bg-sec md:min-h-[140px]">
                  <Image src={img} alt={`${tour.title} ${i + 2}`} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover transition-transform duration-500 hover:scale-105" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {images.slice(0, 6).map((img, i) => (
                <div key={i} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-bg-sec">
                  <Image src={img} alt={`${tour.title} ${i + 1}`} fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover transition-transform duration-500 hover:scale-105" />
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
