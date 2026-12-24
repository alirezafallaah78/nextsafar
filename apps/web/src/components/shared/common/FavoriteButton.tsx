"use client";

import { Heart } from "lucide-react";

interface FavoriteButtonProps {
  active: boolean;
  onToggle: () => void;
  /** sm = نسخه ریسپانسیو کارت لیستی (مثل BaseCardShell حالت list) */
  size?: "sm" | "md";
  /** برای موقعیت‌دهی، مثلاً "absolute top-2 end-2" */
  className?: string;
}

/**
 * دکمه علاقه‌مندی یکپارچه سایت — استایل مرجع: کارت هتل/مقصد (BaseCardShell)
 * منطق favorite (کلید/متا) در کامپوننت مصرف‌کننده می‌ماند؛ این فقط ظاهر است.
 */
export default function FavoriteButton({
  active,
  onToggle,
  size = "md",
  className = "",
}: FavoriteButtonProps) {
  const box = size === "sm" ? "w-7 h-7 sm:w-8 sm:h-8" : "w-8 h-8";
  const icon = size === "sm" ? "w-3 h-3 sm:w-3.5 sm:h-3.5" : "w-3.5 h-3.5";
  const label = active ? "حذف از علاقه‌مندی" : "افزودن به علاقه‌مندی";
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`${box} rounded-md backdrop-blur flex items-center justify-center transition-all shadow-md cursor-pointer z-10 ${
        active
          ? "bg-danger text-white scale-110"
          : "bg-white/95 text-text-muted hover:text-danger"
      } ${className}`}
    >
      <Heart className={`${icon} ${active ? "fill-white" : ""}`} />
    </button>
  );
}
