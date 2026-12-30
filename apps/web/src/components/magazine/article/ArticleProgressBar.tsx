"use client";

import { useEffect, useState } from "react";

interface Props {
  /** id ظرف بدنه مقاله — پیشرفت بر اساس اسکرول داخل همین ظرف محاسبه می‌شود */
  targetId: string;
}

/**
 * نوار پیشرفت مطالعه — چسبان به لبه بالای viewport (RTL: از راست به چپ پر می‌شود)
 * فقط ارتفاع بدنه مقاله ملاک است، نه کل صفحه (هدر/فوتر/مطالب مرتبط حساب نمی‌شوند).
 */
export default function ArticleProgressBar({ targetId }: Props) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height - vh;
      const p = total > 0
        ? Math.min(1, Math.max(0, -rect.top / total))
        : rect.bottom <= vh ? 1 : 0;
      setProgress(p);
    };
    const schedule = () => { if (!raf) raf = window.requestAnimationFrame(update); };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [targetId]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]"
      role="progressbar"
      aria-label="پیشرفت مطالعه"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
    >
      <div
        className="h-full origin-right bg-gradient-to-l from-primary via-primary-dark to-primary shadow-[0_0_8px_rgba(67,171,255,0.55)] transition-transform duration-150 ease-out will-change-transform"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}