"use client";

import { MapPin, Clock, DollarSign, Sun, Phone, Globe } from "lucide-react";
import type { Destination } from "@/types/destination";
import ListingMap from "@/components/shared/map/ListingMap";

interface Props {
  destination: Destination;
  mapDestinations?: Destination[];
  similarDestinations?: Destination[];
}

/* مختصات معتبر: تعریف‌شده و غیر صفر */
const isValidCoords = (d: Destination) =>
  d.coordinates?.lat !== undefined &&
  d.coordinates?.lng !== undefined &&
  d.coordinates.lat !== 0 &&
  d.coordinates.lng !== 0;

export default function DestinationInfoSidebar({
  destination,
  mapDestinations = [],
  similarDestinations = [],
}: Props) {
  const hasCoords = isValidCoords(destination);

  /* ترکیب مقاصد منطقه + مشابه (بدون تکرار اسلاگ) برای پر شدن نقشه */
  const pool = [
    ...mapDestinations,
    ...similarDestinations.filter(
      (s) => !mapDestinations.some((m) => m.slug === s.slug),
    ),
  ].filter(isValidCoords);

  const mapPoints = hasCoords
    ? [
        {
          key: destination.slug,
          lat: destination.coordinates.lat,
          lng: destination.coordinates.lng,
          title: destination.title,
          type: "destination" as const,
          image: destination.image,
          address: destination.address,
        },
        ...pool.slice(0, 5).map((d) => ({
          key: d.slug,
          lat: d.coordinates.lat,
          lng: d.coordinates.lng,
          title: d.title,
          type: "destination" as const,
          image: d.image,
          address: d.address,
        })),
      ]
    : [];

  const facts: Array<{ icon: any; label: string; value: string }> = [
    { icon: MapPin, label: "نوع مقصد", value: destination.type },
    { icon: Clock, label: "مدت بازدید", value: destination.duration || "—" },
    { icon: DollarSign, label: "قیمت ورودی", value: destination.entrance_fee || "—" },
    { icon: Clock, label: "ساعت کاری", value: destination.opening_hours || "—" },
    { icon: Sun, label: "بهترین فصل", value: destination.best_season?.length ? destination.best_season.join("، ") : "—" },
  ];

  return (
    <div className="space-y-4">
      {/* ═══ نقشه — فقط وقتی مختصات معتبر داریم (حتی یک نقطه) ═══ */}
      {mapPoints.length > 0 && (
        <div className="bg-white border border-border rounded-[10px] md:rounded-lg overflow-hidden shadow-sm hover:shadow-card-hover transition-shadow duration-500 ease-out">
          <div className="h-[180px]">
            <ListingMap
              points={mapPoints}
              activeKey={destination.slug}
              height={180}
              showFullscreenButton={true}
              className="rounded-none"
            />
          </div>
        </div>
      )}

      {/* ═══ اطلاعات کلیدی ═══ */}
      <div className="bg-white border border-border rounded-[10px] md:rounded-lg p-4 md:p-5 shadow-sm hover:shadow-card-hover transition-shadow duration-500 ease-out">
        <h3 className="text-sm md:text-base font-extrabold text-text-strong mb-3">اطلاعات کلیدی</h3>
        <div className="divide-y divide-border/60">
          {facts.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.label} className="flex items-start justify-between gap-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-[11px] md:text-xs text-text-muted">{f.label}</span>
                </div>
                <span className="text-[11px] md:text-xs font-bold text-text-strong text-end">{f.value}</span>
              </div>
            );
          })}

          {(destination.phone || destination.website) && (
            <div className="flex items-start justify-between gap-3 py-2.5">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-primary shrink-0" />
                <span className="text-[11px] md:text-xs text-text-muted">تماس</span>
              </div>
              <div className="flex items-center gap-2">
                {destination.phone && (
                  <a
                    href={`tel:${destination.phone}`}
                    className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center hover:bg-primary/20 transition"
                    aria-label="تلفن"
                  >
                    <Phone className="w-4 h-4 text-primary" />
                  </a>
                )}
                {destination.website && (
                  <a
                    href={destination.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center hover:bg-primary/20 transition"
                    aria-label="وب‌سایت"
                  >
                    <Globe className="w-4 h-4 text-primary" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}