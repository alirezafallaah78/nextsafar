"use client";
import { Ship, Train, MapPin, Backpack, Layers } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { KIND_THEME, type KindKey } from "./theme";

const KIND_ICON: Record<KindKey, typeof Ship> = {
  ALL: Layers, SINGLE: Backpack, COMBINED: MapPin, CRUISE: Ship, TRAIN: Train,
};

/** سوییچ نوع تور — رنگ اصلی سایت + جلوه‌ی ملایم (بدون گرادیان/اورورا) */
export function ExperienceSwitcher({ kind, setKind, counts }: {
  kind: KindKey; setKind: (k: KindKey) => void; counts: Record<KindKey, number>;
}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
      {(Object.keys(KIND_THEME) as KindKey[]).map((k) => {
        const I = KIND_ICON[k];
        const active = kind === k;
        return (
          <button key={k} onClick={() => setKind(k)} aria-pressed={active}
            className={`group relative rounded-xl border p-4 text-right transition-all duration-300 ${
              active
                ? "border-primary bg-primary text-white shadow-[0_10px_26px_rgba(67,171,255,0.32)] -translate-y-0.5"
                : "border-border bg-white hover:border-primary hover:-translate-y-0.5 hover:shadow-card-hover"
            }`}>
            <span className={`mb-2.5 inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
              active ? "bg-white/20 text-white" : "bg-primary-lightest text-primary group-hover:bg-primary-light"
            }`}>
              <I className="w-5 h-5" />
            </span>
            <div className={`text-sm font-extrabold ${active ? "text-white" : "text-text-strong"}`}>
              {KIND_THEME[k].label}
            </div>
            <div className={`mt-0.5 text-[12px] font-bold ${active ? "text-white/85" : "text-text-muted"}`}>
              {faDigits(counts[k] || 0)} تور
            </div>
            <span className={`absolute left-3 top-3 h-2 w-2 rounded-full bg-white transition-opacity ${active ? "opacity-100" : "opacity-0"}`} />
          </button>
        );
      })}
    </div>
  );
}
