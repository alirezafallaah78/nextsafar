// src/components/hotels/HotelByTripType.tsx
"use client";

import { useMemo, useState } from "react";
import { Users, Heart, Briefcase, Gem } from "lucide-react";
import HotelGridCard from "./sections/HotelGridCard";
import { faDigits } from "@/lib/api/hotels";
import type { Hotel } from "@/types/hotel";

type TripType = "family" | "romantic" | "business" | "luxury";

const TRIP_TABS: { id: TripType; label: string; icon: any; hint: string }[] = [
  { id: "family", label: "سفر خانوادگی", icon: Users, hint: "هتل‌های مناسب خانواده با امکانات رفاهی" },
  { id: "romantic", label: "سفر رمانتیک", icon: Heart, hint: "اسپا، ساحل و فضای دونفره برای ماه‌عسل" },
  { id: "business", label: "سفر کاری", icon: Briefcase, hint: "مرکز تجاری، اینترنت و ترانسفر" },
  { id: "luxury", label: "سفر لوکس", icon: Gem, hint: "هتل‌های ۵ ستاره با بالاترین امتیاز" },
];

const VALID: TripType[] = ["family", "romantic", "business", "luxury"];

/* ═══ Heuristic سازگار با داده واقعی وردپرس ═══ */
function inferTripTypes(h: Hotel): TripType[] {
  const a = h.amenities || [];
  const has = (...keys: string[]) => keys.some((k) => a.includes(k));
  const stars = h.stars ?? 0;
  const rating = h.rating ?? 0;
  const out: TripType[] = [];

  /* خانواده: amenities family یا (3-4 ستاره + رستوران + پارکینگ/صبحانه) */
  const isFamily =
    has(
      "hotel_family_rooms", "hotel_kids_club", "hotel_playground", "hotel_Kids_meals",
      "hotel_Kid_friendly_buffet", "hotel_water_park", "hotel_Fold_up_bed",
      "hotel_outdoor_pool", "hotel_Indoor_pool",
    ) ||
    (stars >= 3 && stars <= 4 && has("hotel_restaurant") && has("hotel_free_parking", "hotel_free_breakfast"));
  if (isFamily) out.push("family");

  /* رمانتیک: (spa/hot tub/beach) + 3+ ستاره، یا امتیاز خیلی بالا */
  const isRomantic =
    (has(
      "hotel_spa", "hotel_Hot_tub", "hotel_jacuzzi", "hotel_Private_beach_area",
      "hotel_Beachfront", "hotel_Pool_with_view", "hotel_pool_onlt_adult",
      "hotel_Spa_Relaxation_area",
    ) && stars >= 3) ||
    (rating >= 9 && stars >= 4);
  if (isRomantic) out.push("romantic");

  /* کاری: business center / fax یا (wifi + پذیرش ۲۴ ساعته / کارکنان چندزبانه) */
  const isBusiness =
    has("hotel_business_center", "hotel_Meeting_Banquet_facilities", "hotel_Fax_photocopying") ||
    (has("hotel_wifi") && has("hotel_24_hour_reception", "hotel_multilingual_staff", "hotel_early_checkin", "hotel_late_checkout"));
  if (isBusiness) out.push("business");

  /* لوکس: ۵ ستاره یا (۴ ستاره + spa) یا featured با امتیاز بالا */
  const isLuxury =
    stars >= 5 ||
    (stars >= 4 && has("hotel_spa")) ||
    (h.featured && rating >= 8);
  if (isLuxury) out.push("luxury");

  /* Fallback: هیچکدام نبود → بر اساس ستاره */
  if (out.length === 0) {
    if (stars >= 5) out.push("luxury", "business");
    else if (stars >= 4) out.push("business", "romantic");
    else out.push("family");
  }

  return out;
}

function tripTypesOf(h: Hotel): TripType[] {
  const explicit = ((h as { trip_types?: string[] }).trip_types ?? []).filter(
    (t): t is TripType => VALID.includes(t as TripType),
  );
  if (explicit.length > 0) return explicit;
  return inferTripTypes(h);
}

const score = (h: Hotel) => (h.featured ? 100 : 0) + (h.rating ?? 0) + (h.reviews || 0) / 1000;

function categorizeHotels(hotels: Hotel[]): Record<TripType, Hotel[]> {
  const result: Record<TripType, Hotel[]> = { family: [], romantic: [], business: [], luxury: [] };
  if (!Array.isArray(hotels)) return result;
  for (const h of hotels) {
    for (const t of tripTypesOf(h)) result[t].push(h);
  }
  (Object.keys(result) as TripType[]).forEach((t) => result[t].sort((a, b) => score(b) - score(a)));
  return result;
}

interface Props {
  hotels?: Hotel[];
}

export default function HotelByTripType({ hotels = [] }: Props) {
  const categorized = useMemo(() => categorizeHotels(hotels), [hotels]);
  const firstNonEmpty =
    (Object.keys(categorized) as TripType[]).find((t) => categorized[t].length > 0) ?? "family";
  const [activeTab, setActiveTab] = useState<TripType>(firstNonEmpty);

  if (!hotels.length) return null;

  const activeHotels = categorized[activeTab] || [];

  return (
    <section className="py-8 md:py-12">
      <div className="flex items-end justify-between gap-3 mb-5 md:mb-6">
        <div className="min-w-0">
          <h2 className="ns-section-title !mb-1">بهترین هتل‌ها بر اساس نوع سفر</h2>
          <p className="text-xs md:text-sm text-text-muted">
            {TRIP_TABS.find((t) => t.id === activeTab)?.hint}
          </p>
        </div>
      </div>

      <div className="mb-5 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1 bg-bg-sec border border-border rounded-lg p-1 w-fit max-w-full overflow-x-auto scrollbar-hide">
          {TRIP_TABS.map((tab) => {
            const Icon = tab.icon;
            const count = categorized[tab.id].length;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 cursor-pointer ${
                  isActive ? "bg-primary text-white shadow-md" : "text-text-muted hover:text-primary-dark"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-primary"}`} />
                <span>{tab.label}</span>
                <span
                  className={`min-w-[20px] h-5 px-1.5 inline-flex items-center justify-center rounded-md text-[10px] font-black ${
                    isActive ? "bg-white/20 text-white" : "bg-white border border-border text-text-subtle"
                  }`}
                >
                  {faDigits(count)}
                </span>
              </button>
            );
          })}
        </div>
        <span className="text-xs md:text-sm text-text-muted font-bold">
          {faDigits(activeHotels.length)} هتل
        </span>
      </div>

      {activeHotels.length > 0 ? (
        <>
          <div className="md:hidden flex gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-2 -mx-4 px-4 scroll-px-4">
            {activeHotels.slice(0, 8).map((h) => (
              <div key={h.id} className="w-[280px] flex-shrink-0 snap-start">
                <HotelGridCard hotel={h} />
              </div>
            ))}
          </div>
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
            {activeHotels.slice(0, 8).map((h) => (
              <HotelGridCard key={h.id} hotel={h} />
            ))}
          </div>
        </>
      ) : (
        <div className="rounded-[10px] md:rounded-lg border border-border bg-white p-10 text-center text-sm text-text-muted">
          هتلی برای این نوع سفر یافت نشد
        </div>
      )}
    </section>
  );
}