"use client";

import { Heart } from "lucide-react";

interface Props {
  active: boolean;
  onToggle: () => void;
  id: string;
  className?: string;
}

/** دکمه علاقه‌مندی یکپارچه — ظاهر یکسان در کارت گرید، کارت لیست و همه‌جا */
export default function TourFavoriteButton({ active, onToggle, id, className = "" }: Props) {
  return (
    <button
      type="button"
      data-tour-id={id}
      aria-label={active ? "حذف از ذخیره‌شده‌ها" : "ذخیره"}
      aria-pressed={active}
      title={active ? "حذف از ذخیره‌شده‌ها" : "ذخیره"}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(); }}
      className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border bg-white transition-all duration-200 ${
        active
          ? "border-danger/40 text-danger shadow-sm"
          : "border-border text-text-muted hover:border-danger/40 hover:text-danger"
      } ${className}`}
    >
      <Heart className={`h-4 w-4 transition-transform duration-200 ${active ? "fill-current scale-110" : ""}`} />
    </button>
  );
}
