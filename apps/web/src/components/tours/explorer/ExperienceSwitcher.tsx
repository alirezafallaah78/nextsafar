"use client";
import { Ship, Train, MapPin, Backpack, Layers } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { KIND_THEME, type KindKey } from "./theme";

const KIND_ICON: Record<KindKey, typeof Ship> = {
  ALL: Layers, SINGLE: Backpack, COMBINED: MapPin, CRUISE: Ship, TRAIN: Train,
};

export function ExperienceSwitcher({ kind, setKind, counts }: {
  kind: KindKey; setKind: (k: KindKey) => void; counts: Record<KindKey, number>;
}) {
  return (
    <div className="mb-5 md:mb-8">
      {/* موبایل: ریل افقی داخل کانتینر (فاصله از لبه حفظ می‌شود) — دسکتاپ: گرید ۵ ستونه تمام‌عرض */}
      <div className="flex snap-x snap-proximity gap-2.5 overflow-x-auto overscroll-x-contain pb-1 scrollbar-hide md:grid md:grid-cols-5 md:gap-3 md:overflow-visible md:pb-0">
        {(Object.keys(KIND_THEME) as KindKey[]).map((k) => {
          const I = KIND_ICON[k];
          const active = kind === k;
          return (
            <button
              key={k}
              onClick={() => setKind(k)}
              aria-pressed={active}
              className={`group relative w-[146px] shrink-0 snap-start rounded-xl border p-3 text-right transition-all duration-300 sm:w-[164px] md:w-full md:min-w-0 md:shrink md:p-4 ${
                active
                  ? "border-primary bg-primary text-white shadow-[0_8px_20px_rgba(67,171,255,0.28)] md:-translate-y-0.5"
                  : "border-border bg-white hover:border-primary hover:shadow-card-hover md:hover:-translate-y-0.5"
              }`}
            >
              <span className={`mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors md:mb-2.5 md:h-10 md:w-10 ${
                active ? "bg-white/20 text-white" : "bg-primary-lightest text-primary group-hover:bg-primary-light"
              }`}>
                <I className="h-[18px] w-[18px] md:h-5 md:w-5" />
              </span>
              <div className={`truncate text-[13px] font-extrabold md:text-sm ${active ? "text-white" : "text-text-strong"}`}>
                {KIND_THEME[k].label}
              </div>
              <div className={`mt-0.5 text-[12px] font-bold ${active ? "text-white/85" : "text-text-muted"}`}>
                {faDigits(counts[k] || 0)} تور
              </div>
              <span className={`absolute left-2.5 top-2.5 h-2 w-2 rounded-full bg-white transition-opacity ${active ? "opacity-100" : "opacity-0"}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
