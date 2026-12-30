"use client";

/**
 * CarouselButton — دکمه مشترکِ چپ/راستِ کاروسل و تعویض عکس در کل سایت.
 * RTL: dir="next" → ChevronLeft (سمت end)، dir="prev" → ChevronRight (سمت start).
 * reveal="hover": موبایل همیشه نمایان، دسکتاپ با hover (رفتار کارت‌ها).
 * reveal="always": همیشه نمایان (گالری/هیرو).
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
}

export default function CarouselButton({
  dir, onClick, className = "", size = "md", reveal = "hover", label, disabled,
}: CarouselButtonProps) {
  const Icon = dir === "next" ? ChevronLeft : ChevronRight;
  const side = dir === "next" ? "end-2" : "start-2";
  const dims = size === "sm" ? "w-7 h-7" : size === "lg" ? "w-10 h-10" : "w-8 h-8 sm:w-7 sm:h-7";
  const iconDims = size === "lg" ? "w-5 h-5" : "w-3.5 h-3.5";
  const vis = reveal === "always" ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label ?? (dir === "next" ? "عکس بعدی" : "عکس قبلی")}
      className={`absolute ${side} top-1/2 -translate-y-1/2 ${dims} rounded-md bg-white/95 backdrop-blur flex items-center justify-center text-text-strong hover:bg-white transition-all ${vis} shadow-md z-10 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
    >
      <Icon className={iconDims} />
    </button>
  );
}
