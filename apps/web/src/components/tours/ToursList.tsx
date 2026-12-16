"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import {
  extractTourImages,
  minTourPrice,
  minTourSecondaryPrice,
  nextTourDate,
} from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import Link from "next/link";
import Image from "next/image";

type SortKey = "popular" | "price_asc" | "price_desc" | "duration";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "popular", label: "محبوب‌ترین" },
  { key: "price_asc", label: "ارزان‌ترین" },
  { key: "price_desc", label: "گران‌ترین" },
  { key: "duration", label: "کوتاه‌ترین" },
];

const CURRENCY_LABELS: Record<string, string> = {
  IRR: "تومان", USD: "دلار", EUR: "یورو", AED: "درهم", TRY: "لیر", GBP: "پوند",
};

interface Props { tours: ApiTour[] }

export default function ToursList({ tours }: Props) {
  const [sort, setSort] = useState<SortKey>("popular");
  const [cat, setCat] = useState<string>("all");

  const categories = useMemo(() => {
    const m = new Map<string, number>();
    tours.forEach((t) => {
      const name = t.category?.name;
      if (name) m.set(name, (m.get(name) || 0) + 1);
    });
    return Array.from(m, ([name, count]) => ({ name, count }));
  }, [tours]);

  const filtered = useMemo(() => {
    let r = [...tours];
    if (cat !== "all") r = r.filter((t) => t.category?.name === cat);
    switch (sort) {
      case "price_asc": r.sort((a, b) => minTourPrice(a) - minTourPrice(b)); break;
      case "price_desc": r.sort((a, b) => minTourPrice(b) - minTourPrice(a)); break;
      case "duration": r.sort((a, b) => (a.durationDays || 99) - (b.durationDays || 99)); break;
      default: break;
    }
    return r;
  }, [tours, sort, cat]);

  const chip = (active: boolean) =>
    `flex items-center gap-1.5 shrink-0 px-4 py-2 rounded-md border text-xs font-bold transition whitespace-nowrap ${
      active
        ? "bg-tour text-white border-tour shadow-sm"
        : "bg-white text-text-muted border-border hover:border-tour/50 hover:text-tour"
    }`;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1 -mx-1 px-1 max-w-full">
          <button onClick={() => setCat("all")} className={chip(cat === "all")}>
            همه
            <span className={`px-2 rounded-full text-[10px] font-black ${cat === "all" ? "bg-white/25" : "bg-bg-sec text-text-subtle"}`}>
              {faDigits(tours.length)}
            </span>
          </button>
          {categories.map((c) => (
            <button key={c.name} onClick={() => setCat(c.name)} className={chip(cat === c.name)}>
              {c.name}
              <span className={`px-2 rounded-full text-[10px] font-black ${cat === c.name ? "bg-white/25" : "bg-bg-sec text-text-subtle"}`}>
                {faDigits(c.count)}
              </span>
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 shrink-0">
          <SlidersHorizontal className="w-4 h-4 text-text-muted" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="text-xs font-bold text-text-strong bg-white border border-border rounded-md px-4 py-2 focus:outline-none focus:border-tour"
          >
            {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
          {filtered.map((t) => <TourCard key={t.id} tour={t} />)}
        </div>
      ) : (
        <div className="rounded-[10px] md:rounded-lg border border-border bg-white p-10 text-center">
          <X className="w-8 h-8 text-text-subtle mx-auto mb-3" />
          <p className="text-sm text-text-muted">توری در این دسته‌بندی یافت نشد</p>
        </div>
      )}
    </div>
  );
}

function TourCard({ tour }: { tour: ApiTour }) {
  const image = extractTourImages(tour.images)[0];
  const price = minTourPrice(tour);
  const secondaryPrice = minTourSecondaryPrice(tour);
  const next = nextTourDate(tour);
  const primaryLabel = CURRENCY_LABELS[tour.primaryCurrency] || "تومان";
  const secondaryLabel = CURRENCY_LABELS[tour.secondaryCurrency || ""] || "دلار";
  const hasDurationOrTransport = tour.durationDays || tour.transportType;

  return (
    <Link
      href={`/tours/${tour.slug}`}
      className="group rounded-[10px] md:rounded-lg border border-border bg-white overflow-hidden hover:border-tour hover:shadow-card-hover transition-all duration-500 flex flex-col"
    >
      <div className="relative h-[200px] bg-bg-sec overflow-hidden">
        {image ? (
          <Image
            src={image}
            alt={tour.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-subtle">
            بدون تصویر
          </div>
        )}
        {tour.category && (
          <span className="absolute top-2 right-2 px-2 py-1 rounded-sm bg-white/95 backdrop-blur text-[10px] font-bold text-tour">
            {tour.category.name}
          </span>
        )}
        {tour.destination && (
          <span className="absolute top-2 left-2 px-2 py-1 rounded-sm bg-black/60 backdrop-blur text-[10px] font-bold text-white">
            {tour.destination.name}
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col gap-2 min-w-0 flex-1">
        <h3 className="text-sm md:text-base font-extrabold text-text-strong line-clamp-2 group-hover:text-tour transition-colors">
          {tour.title}
        </h3>

        {hasDurationOrTransport && (
          <div className="flex items-center gap-2 text-[11px] text-text-muted">
            {tour.durationDays && (
              <span className="px-2 py-1 rounded-md bg-bg-sec">
                {faDigits(tour.durationDays)} روز
                {tour.durationNights ? ` / ${faDigits(tour.durationNights)} شب` : ""}
              </span>
            )}
            {tour.transportType && (
              <span className="px-2 py-1 rounded-md bg-bg-sec">{tour.transportType}</span>
            )}
          </div>
        )}

        {next && (
          <div className="text-[11px] text-text-muted flex items-center justify-between">
            <span>نزدیک‌ترین حرکت</span>
            <span className="font-bold text-[12px] text-text-strong">
              {new Date(next.startDate).toLocaleDateString("fa-IR")}
            </span>
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-border/60 flex items-end justify-between gap-2">
          {price > 0 ? (
            <div>
              <div className="text-xs text-text-muted">شروع از</div>
              <div className="text-sm md:text-base font-black text-tour">
                {faDigits(price.toLocaleString())} <span className="text-[10px] font-bold text-text-muted">{primaryLabel}</span>
              </div>
              {secondaryPrice && secondaryPrice > 0 && (
                <div className="text-[12px] text-text-muted mt-0.5">
                  ≈ {faDigits(secondaryPrice.toLocaleString())} {secondaryLabel}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-text-muted">استعلام قیمت</div>
          )}
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-tour/10 text-tour text-[11px] font-bold group-hover:bg-tour group-hover:text-white transition">
            مشاهده
          </span>
        </div>
      </div>
    </Link>
  );
}
