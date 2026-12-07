"use client";

import { Utensils, Coffee, Wine } from "lucide-react";
import type { Hotel } from "@/types/hotel";

const DINING_AMENITIES: Array<{ key: string; label: string; icon: any }> = [
  { key: "hotel_restaurant", label: "رستوران", icon: Utensils },
  { key: "hotel_bar", label: "بار", icon: Wine },
  { key: "hotel_snack_bar", label: "اسنک بار", icon: Utensils },
  { key: "hotel_coffee_house_site", label: "قهوه‌خانه", icon: Coffee },
  { key: "hotel_Pool_bar", label: "بار کنار استخر", icon: Wine },
  { key: "hotel_minibar", label: "مینی‌بار", icon: Utensils },
  { key: "hotel_free_breakfast", label: "صبحانه رایگان", icon: Coffee },
  { key: "hotel_Breakfast_in_the_room", label: "صبحانه در اتاق", icon: Coffee },
];

export default function HotelRestaurants({ hotel }: { hotel?: Hotel }) {
  const amenities = hotel?.amenities ?? [];

  const fromAmenities = DINING_AMENITIES.filter((a) => amenities.includes(a.key));

  const fromNearby = (hotel?.near_locations ?? [])
    .filter((l) => {
      const t = `${l.type ?? ""} ${l.category ?? ""}`.toLowerCase();
      return t.includes("restaurant") || t.includes("رستوران") || t.includes("cafe") || t.includes("کافه");
    })
    .map((l) => ({ key: `near-${l.post_id ?? l.name}`, label: l.name || "رستوران اطراف", icon: Utensils }));

  const items = [...fromAmenities, ...fromNearby];
  if (items.length === 0) return null;

  return (
    <section id="restaurants">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="min-w-0">
          <h2 className="ns-section-title !mb-1">رستوران‌ها و بارها</h2>
          <p className="text-xs md:text-sm text-text-muted">گزینه‌های غذایی در هتل و اطراف آن</p>
        </div>
      </div>

      <div className="rounded-[10px] md:rounded-lg border border-border bg-white p-5 md:p-6">
        <div className="space-y-2">
          {items.map((r) => {
            const Icon = r.icon;
            return (
              <div
                key={r.key}
                className="flex items-center gap-3 p-3 rounded-[10px] md:rounded-lg bg-white border border-border hover:border-primary-light hover:shadow-card-hover transition-all duration-500 ease-out"
              >
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-white border border-border flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 md:w-5 md:h-5 text-primary" />
                </div>
                <span className="text-xs md:text-sm font-bold text-text">{r.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}