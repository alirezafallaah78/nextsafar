"use client";

import { Star } from "lucide-react";
import type { Hotel } from "@/types/hotel";
import { faDigits } from "@/lib/api/hotels";

const POINT_LABELS: Record<string, string> = {
  cleanliness: "نظافت",
  location: "موقعیت مکانی",
  services: "خدمات",
  staff: "کارکنان",
  facilities: "امکانات",
  comfort: "راحتی",
};

const ratingLabel = (r: number) =>
  r >= 9 ? "عالی" : r >= 8 ? "خیلی خوب" : r >= 7 ? "خوب" : r >= 5 ? "متوسط" : r > 0 ? "قابل قبول" : "بدون امتیاز";

interface Props { hotel: Hotel }

export default function HotelReviewsSection({ hotel }: Props) {
  const categories = Object.entries(hotel.rating_points ?? {})
    .filter(([, score]) => Number(score) > 0)
    .map(([key, score]) => ({ label: POINT_LABELS[key] || key, score: Number(score) }));

  const filledStars = Math.round(hotel.rating / 2);

  return (
    <section id="reviews">
      <div className="flex items-center justify-between gap-3 mb-5 md:mb-6">
        <div className="min-w-0">
          <h2 className="ns-section-title !mb-1">نظرات مهمانان</h2>
          <p className="text-xs md:text-sm text-text-muted">امتیاز و ارزیابی این هتل</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4 md:gap-6">
        {/* کارت امتیاز کل */}
        <div className="rounded-[10px] md:rounded-lg bg-gradient-to-br from-primary to-primary-dark text-white p-5 md:p-6 flex flex-col items-center text-center shadow-card-hover relative overflow-hidden">
          <div className="absolute -top-12 -start-12 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
          <div className="absolute -bottom-16 -end-10 w-40 h-40 rounded-full bg-white/5 pointer-events-none" />

          <span className="text-[10px] md:text-xs font-bold bg-white/15 px-3 py-1 rounded-full backdrop-blur relative">
            امتیاز کل
          </span>

          <div className="flex items-end gap-1 mt-3 relative">
            <span className="text-5xl md:text-6xl font-black leading-none">
              {faDigits(hotel.rating.toFixed(1))}
            </span>
            <span className="text-xs md:text-sm font-bold text-white/70 mb-1">/۱۰</span>
          </div>

          <span className="mt-3 px-4 py-1 rounded-sm bg-white text-primary text-[11px] md:text-xs font-black relative">
            {ratingLabel(hotel.rating)}
          </span>

          <div className="flex gap-0.5 mt-3 relative">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`w-4 h-4 ${i < filledStars ? "fill-white text-white" : "text-white/30"}`}
              />
            ))}
          </div>

          <p className="text-[10px] md:text-[11px] text-white/80 mt-2 relative">
            {hotel.reviews > 0
              ? `بر اساس ${faDigits(hotel.reviews.toLocaleString())} نظر ثبت‌شده`
              : "هنوز نظری ثبت نشده است"}
          </p>
        </div>

        {/* ستون محتوا */}
        <div className="space-y-4 md:space-y-5 min-w-0">
          {categories.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categories.map((c) => (
                <div
                  key={c.label}
                  className="p-3 md:p-4 rounded-[10px] md:rounded-lg border border-border bg-white hover:border-primary-light hover:shadow-card-hover transition-all duration-500 ease-out"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] md:text-xs font-bold text-text">{c.label}</span>
                    <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] md:text-xs font-black">
                      {faDigits(c.score.toFixed(1))}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-bg-sec overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-primary to-primary-light transition-all duration-700"
                      style={{ width: `${Math.min(c.score * 10, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 rounded-[10px] md:rounded-lg border border-border bg-bg-sec/50 text-center">
              <p className="text-xs md:text-sm text-text-muted">
                هنوز امتیاز تفکیکی برای این هتل ثبت نشده است.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}