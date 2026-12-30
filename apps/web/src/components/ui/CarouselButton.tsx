"use client";

/**
 * CarouselButton — دکمه مشترکِ چپ/راستِ کاروسل و تعویض عکس در کل سایت.
 * RTL: dir="next" → ChevronLeft (سمت end)، dir="prev" → ChevronRight (سمت start).
 * variant="overlay": روی تصویر (کارت‌ها/گالری/هیرو).
 * variant="rail": کنارِ ریلِ اسکرول (کاروسل‌های افقی صفحه اصلی) — فقط دسکتاپ.
 * reveal="hover": موبایل همیشه نمایان، دسکتاپ با hover. reveal="always": همیشه.
 */
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface CarouselButtonProps {
  dir: "prev" | "next";
  onClick: (e: React.MouseEvent) => void;
  className?: string;
  size?: "sm" | "md" | "lg";
  reveal?: "always" | "hover";
  label?: string;
  disabled?: boolean;
  variant?: "overlay" | "rail";
}

export default function CarouselButton({
  dir, onClick, className = "", size = "md", reveal = "hover", label, disabled,
  variant = "overlay",
}: CarouselButtonProps) {
  const Icon = dir === "next" ? ChevronLeft : ChevronRight;
  const aria = label ?? (dir === "next" ? "عکس بعدی" : "عکس قبلی");

  if (variant === "rail") {
    const side = dir === "next" ? "-end-5" : "-start-5";
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={aria}
        className={`hidden md:flex absolute ${side} top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-md bg-white shadow-card-hover border border-border items-center justify-center text-text hover:text-primary disabled:opacity-40 transition cursor-pointer ${className}`}
      >
        <Icon className="w-5 h-5" />
      </button>
    );
  }

  const side = dir === "next" ? "end-2" : "start-2";
  const dims = size === "sm" ? "w-7 h-7" : size === "lg" ? "w-10 h-10" : "w-8 h-8 sm:w-7 sm:h-7";
  const iconDims = size === "lg" ? "w-5 h-5" : "w-3.5 h-3.5";
  const vis = reveal === "always" ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={aria}
      className={`absolute ${side} top-1/2 -translate-y-1/2 ${dims} rounded-full bg-white/95 backdrop-blur flex items-center justify-center text-text-strong hover:bg-white transition-all ${vis} shadow-md z-10 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
    >
      <Icon className={iconDims} />
    </button>
  );
}
