"use client";
import { Heart } from "lucide-react";

/** دکمه علاقه‌مندی — استایل یکسان با دکمه‌های تور */
export default function TourFavoriteButton({
  active, onToggle, className = "", id,
}: { active: boolean; onToggle: () => void; className?: string; id?: string }) {
  return (
    <button type="button" onClick={onToggle} aria-pressed={active} data-id={id}
      aria-label={active ? "حذف از علاقه‌مندی" : "افزودن به علاقه‌مندی"}
      className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-8 sm:w-8 ${
        active ? "border-transparent bg-danger text-white shadow-[0_4px_12px_rgba(239,68,68,0.35)]"
               : "border-white/60 bg-white/90 text-slate-700 hover:bg-white hover:text-danger"
      } ${className}`}>
      <Heart className={`h-4 w-4 ${active ? "fill-current" : ""}`} />
    </button>
  );
}
