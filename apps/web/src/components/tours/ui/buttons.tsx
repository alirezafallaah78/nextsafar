"use client";
import Link from "next/link";
import type { ReactNode } from "react";

const BASE =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md font-bold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50";

const SIZES: Record<string, string> = {
  xs: "h-8 px-2.5 text-[12px]",
  sm: "h-9 px-3.5 text-[12px]",
  md: "h-11 px-5 text-[13px]",
  lg: "h-12 px-6 text-[14px]",
};

const VARIANTS: Record<string, string> = {
  primary: "border border-transparent bg-primary text-white shadow-[0_6px_16px_rgba(67,171,255,0.28)] hover:bg-primary-dark",
  outline: "border border-border bg-white text-text-strong hover:border-primary hover:bg-primary-lightest hover:text-primary-dark",
  ghost: "border border-transparent bg-transparent text-text-muted hover:bg-bg-sec hover:text-text-strong",
  danger: "border border-danger/30 bg-white text-danger hover:bg-danger/10",
  onDark: "border border-white/20 bg-white/15 text-white hover:bg-white/25",
};

type CtaProps = {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  active?: boolean;
  fullWidth?: boolean;
  className?: string;
  ariaLabel?: string;
  type?: "button" | "submit";
};

/** دکمه اصلی تور — یک استایل برای همه‌ی CTAها */
export function TourCta({
  children, href, onClick, variant = "primary", size = "sm",
  active = false, fullWidth = false, className = "", ariaLabel, type = "button",
}: CtaProps) {
  const cls = `${BASE} ${SIZES[size]} ${active ? VARIANTS.primary : VARIANTS[variant]} ${fullWidth ? "w-full" : ""} ${className}`;
  if (href) return <Link href={href} aria-label={ariaLabel} className={cls}>{children}</Link>;
  return <button type={type} onClick={onClick} aria-label={ariaLabel} aria-pressed={onClick && variant === "outline" ? active : undefined} className={cls}>{children}</button>;
}

/** دکمه آیکونی مربعی — مقایسه، مشاهده سریع، بستن و … */
export function TourIconButton({
  children, label, onClick, active = false, surface = false, size = "sm", className = "",
}: {
  children: ReactNode; label: string; onClick: () => void;
  active?: boolean; surface?: boolean; size?: "xs" | "sm"; className?: string;
}) {
  const dim = size === "xs" ? "h-8 w-8" : "h-9 w-9 sm:h-8 sm:w-8";
  const look = active
    ? "border-transparent bg-primary text-white shadow-[0_4px_12px_rgba(67,171,255,0.35)]"
    : surface
      ? "border-white/60 bg-white/90 text-slate-700 hover:bg-white hover:text-primary"
      : "border-border bg-white text-text-muted hover:border-primary hover:bg-primary-lightest hover:text-primary";
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={active} title={label}
      className={`${BASE} ${dim} rounded-full border p-0 ${look} ${className}`}>
      {children}
    </button>
  );
}

/** چیپ انتخابی — تاریخ حرکت و گزینه‌های کوتاه */
export function TourChip({
  children, active = false, onClick, className = "",
}: { children: ReactNode; active?: boolean; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`${BASE} h-9 whitespace-nowrap rounded-lg border px-3 text-[12px] ${
        active ? "border-transparent bg-primary text-white" : "border-border bg-bg-sec text-text hover:border-primary hover:text-primary-dark"
      } ${className}`}>
      {children}
    </button>
  );
}
