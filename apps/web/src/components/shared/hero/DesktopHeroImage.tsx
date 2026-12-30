// src/components/shared/hero/DesktopHeroImage.tsx
import type { CSSProperties } from "react";

/**
 * تصویر هیروی «فقط دسکتاپ» — تضمینِ صفر بایت در موبایل.
 *
 * چرا background-image و نه <img>/<picture>؟
 *  - <img> حتی داخل ظرفِ display:none هم دانلود می‌شود (و next/image با priority
 *    یک <link rel=preload> هم تزریق می‌کند). <source media> هم توسط preload-scanner
 *    همیشه ارزیابی نمی‌شود؛ برای همین در موبایل باز هم دانلود دیده می‌شد.
 *  - مرورگر background-image را فقط وقتی دانلود می‌کند که المان واقعاً رندر شود.
 *    ظرفِ هیرو `hidden md:block` است ⇒ در موبایل display:none ⇒ هیچ درخواستی ثبت نمی‌شود.
 *  - علاوه بر آن، خودِ قانون CSS هم media-gated است (دو لایه محافظت).
 *  - بدون JS، SSR-safe، بدون hydration mismatch و بدون CLS (نسبت ظرف ثابت است).
 *  - فایل هیرو webpِ بهینه است و مستقیم از /public سرو می‌شود (بدون /_next/image).
 *
 * دسترس‌پذیری: role="img" + aria-label معادل altِ تصویر.
 */
interface DesktopHeroImageProps {
  src: string;
  alt: string;
  fit?: "cover" | "contain";
  position?: "center" | "top";
  className?: string;
}

export default function DesktopHeroImage({
  src,
  alt,
  fit = "cover",
  position = "center",
  className = "",
}: DesktopHeroImageProps) {
  if (!src) return null;

  const fitCls = fit === "contain" ? "bg-contain" : "bg-cover";
  const posCls = position === "top" ? "bg-top" : "bg-center";

  return (
    <div
      role="img"
      aria-label={alt || undefined}
      className={`ns-hero-media absolute inset-0 ${fitCls} ${posCls} ${className}`}
      style={{ "--ns-hero-img": `url("${src}")` } as CSSProperties}
    />
  );
}
