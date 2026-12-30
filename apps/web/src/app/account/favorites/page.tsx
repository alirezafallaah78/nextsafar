"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Heart, Trash2, BedDouble, Backpack, Plane, UtensilsCrossed,
  Stethoscope, MapPin, BookOpen, Newspaper,
} from "lucide-react";
import { EmptyState } from "@/components/account/ui";
import { useFavorites, pullFromServer, favCategory, type FavItem } from "@/lib/favorites";
import { optimizedImage } from "@/lib/api/hotels";

const FAV_TABS = [
  { key: "", label: "همه", icon: Heart },
  { key: "hotel", label: "هتل", icon: BedDouble },
  { key: "tour", label: "تور", icon: Backpack },
  { key: "destination", label: "مقصد گردشگری", icon: MapPin },
  { key: "airport", label: "فرودگاه", icon: Plane },
  { key: "restaurant", label: "رستوران", icon: UtensilsCrossed },
  { key: "hospital", label: "بیمارستان", icon: Stethoscope },
  { key: "travelguide", label: "راهنمای سفر", icon: BookOpen },
  { key: "travelnews", label: "خبر", icon: Newspaper },
];

const CAT_LABEL: Record<string, string> = {
  hotel: "هتل", tour: "تور", destination: "مقصد", airport: "فرودگاه",
  restaurant: "رستوران", hospital: "بیمارستان", travelguide: "راهنما", travelnews: "خبر", other: "سایر",
};

export default function FavoritesPage() {
  const [tab, setTab] = useState("");
  const { items, toggle } = useFavorites();

  useEffect(() => { pullFromServer(); }, []);

  const grouped = useMemo(() => {
    const g: Record<string, FavItem[]> = {};
    for (const it of items) {
      const c = favCategory(it);
      (g[c] ||= []).push(it);
    }
    return g;
  }, [items]);

  const visible = useMemo(() => {
    const list = tab ? (grouped[tab] ?? []) : items;
    return [...list].sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }, [tab, grouped, items]);

  const total = items.length;

  return (
    <div className="space-y-5">
      <h1 className="text-lg md:text-xl font-extrabold text-text-strong">علاقه‌مندی‌ها</h1>

      <div className="-mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto scrollbar-hide">
        <div className="flex gap-2 min-w-max md:min-w-0 md:flex-wrap pb-1">
          {FAV_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            const count = t.key === "" ? total : (grouped[t.key]?.length ?? 0);
            if (t.key !== "" && count === 0) return null;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-white shadow-sm"
                    : "bg-white border border-border text-text-muted hover:text-text-strong hover:border-primary-light"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {t.label}
                {count > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${active ? "bg-white/20" : "bg-bg-sec text-text-muted"}`}>
                    {count.toLocaleString("fa-IR")}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {total === 0 ? (
        <EmptyState
          icon={Heart}
          title="لیست علاقه‌مندی خالیه"
          desc="هتل‌ها، تورها و مقاصد مورد علاقه‌ت رو اینجا ذخیره کن"
          cta="کشف مقاصد"
          href="/destinations"
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Heart}
          title={`در دسته «${FAV_TABS.find((t) => t.key === tab)?.label}» آیتمی نیست`}
          desc="از دسته‌های دیگر دیدن کن"
          cta="همه علاقه‌مندی‌ها"
          href="/account/favorites"
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          {visible.map((f) => {
            const cat = favCategory(f);
            const img = optimizedImage(f.image, 400) ?? f.image;
            const TabIcon = FAV_TABS.find((t) => t.key === cat)?.icon ?? Heart;
            return (
              <div key={f.key} className="ns-card overflow-hidden group relative">
                <Link href={f.url || "#"} className="block">
                  <div className="relative aspect-[4/3] bg-bg-sec">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt={f.title || CAT_LABEL[cat]} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <TabIcon className="w-8 h-8 text-text-subtle/40" />
                      </div>
                    )}
                    <span className="absolute top-2 start-2 px-2 py-1 rounded-md text-[9px] font-bold bg-black/55 text-white backdrop-blur flex items-center gap-1">
                      <TabIcon className="w-3 h-3" />
                      {CAT_LABEL[cat] ?? "سایر"}
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="text-xs md:text-sm font-bold text-text-strong line-clamp-1">
                      {f.title || CAT_LABEL[cat]}
                    </div>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => toggle(f.key)}
                  className="absolute top-2 end-2 w-8 h-8 rounded-full bg-white/90 backdrop-blur flex items-center justify-center text-danger hover:bg-danger hover:text-white transition-colors cursor-pointer"
                  aria-label="حذف از علاقه‌مندی‌ها"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
