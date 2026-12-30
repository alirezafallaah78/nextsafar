"use client";

import Link from "next/link";
import { MapPin, Home, Clock, DollarSign } from "lucide-react";
import BreadcrumbNav, { type BreadcrumbItem } from "@/components/shared/common/BreadcrumbNav";
import { faDigits } from "@/lib/api/hotels";
import DetailActions from "@/components/shared/DetailActions";
import type { Destination } from "@/types/destination";

interface Props {
  destination: Destination;
}

const TYPE_COLORS: Record<string, string> = {
  "تاریخی": "bg-amber-100 text-amber-800 border-amber-200",
  "طبیعی": "bg-emerald-100 text-emerald-800 border-emerald-200",
  "مدرن": "bg-blue-100 text-blue-800 border-blue-200",
  "فرهنگی": "bg-purple-100 text-purple-800 border-purple-200",
  "مذهبی": "bg-rose-100 text-rose-800 border-rose-200",
  "تفریحی": "bg-pink-100 text-pink-800 border-pink-200",
};

export default function DestinationHeader({ destination }: Props) {
  const countrySlug = destination.country_slug || destination.country;
  const citySlug = destination.city_slug || destination.city;
  const countryLabel = destination.country_name || destination.country;
  const cityLabel = destination.city_name || destination.city;

  const breadcrumbItems = [
    { label: "خانه", href: "/", icon: Home },
    { label: "مقصدها", href: "/destinations" },
    countrySlug && { label: countryLabel, href: `/destinations/${countrySlug}` },
    citySlug && countrySlug && { label: cityLabel, href: `/destinations/${countrySlug}/${citySlug}` },
    { label: destination.title, href: "" },
  ].filter(Boolean) as BreadcrumbItem[];

  const typeColor = TYPE_COLORS[destination.type] || "bg-pink-100 text-pink-800 border-pink-200";
  const ratingLabel =
    destination.rating >= 9 ? "عالی" : destination.rating >= 8 ? "خیلی خوب" : destination.rating >= 7 ? "خوب" : destination.rating >= 5 ? "متوسط" : "قابل قبول";

  return (
    <header className="bg-white">
      <div className="ns-container pt-6 md:pt-8 pb-4 md:pb-4">
        <BreadcrumbNav items={breadcrumbItems} />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 lg:gap-6 items-start">
          <div className="min-w-0 space-y-3">
            <h1 className="text-lg md:text-2xl lg:text-3xl font-extrabold text-text-strong leading-tight tracking-tight">
              {destination.title}
            </h1>

            {destination.title_en && (
              <p className="text-[11px] md:text-sm text-text-muted" dir="ltr" style={{ fontStyle: "italic" }}>
                {destination.title_en}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 md:gap-3 flex-wrap">
                <span className={`px-2 py-0.5 rounded-md text-[10px] md:text-xs font-bold border ${typeColor}`}>
                  {destination.type}
                </span>

                {destination.rating > 0 && (
                  <div className="inline-flex items-center gap-1 md:gap-1.5">
                    <span className="px-1.5 py-0.5 md:px-2 md:py-1 rounded-md bg-success/10 border border-success/20 text-[11px] md:text-sm font-black text-success leading-none">
                      {faDigits(destination.rating.toFixed(1))}
                    </span>
                    <span className="text-[10px] md:text-xs font-bold text-success">{ratingLabel}</span>
                    <span className="text-[9px] md:text-[11px] text-text-muted">
                      ({faDigits((destination.reviews || 0).toLocaleString())} نظر)
                    </span>
                  </div>
                )}

                {destination.duration && destination.duration !== "—" && (
                  <div className="inline-flex items-center gap-1 text-[10px] md:text-xs text-text-muted">
                    <Clock className="w-3 h-3" />
                    <span>{destination.duration}</span>
                  </div>
                )}

                <div className="inline-flex items-center gap-1 text-[10px] md:text-xs text-text-muted">
                  <DollarSign className="w-3 h-3" />
                  <span>{destination.price_level}</span>
                </div>
              </div>

              <div className="inline-flex items-center gap-1 md:gap-1.5 text-[11px] md:text-sm text-text-muted">
                <span dir="ltr" className="truncate max-w-[120px] md:max-w-none">
                  {destination.address}
                </span>
                <MapPin className="w-3 h-3 md:w-4 md:h-4 text-primary shrink-0" />
              </div>
            </div>
          </div>

          <DetailActions
            className="hidden lg:inline-flex justify-end shrink-0"
            source="destinations"
            id={destination.id}
            title={destination.title}
            image={destination.image}
            url={`/destinations/${destination.slug}`}
          />
        </div>
      </div>
    </header>
  );
}