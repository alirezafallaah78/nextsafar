"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { HERO_TABS } from "@/lib/constants/hero-images";

export default function HeroBackground({ activeTab }: { activeTab: string }) {
  const [i, setI] = useState(0);

  const activeImages = HERO_TABS[activeTab]?.images ?? [];
  const activeSrc = activeImages[i % (activeImages.length || 1)] ?? "";

  /* ✅ چرخش خودکار فقط وقتی تب فعال بیش از یک تصویر دارد */
  useEffect(() => {
    setI(0);
    if (activeImages.length < 2) return;
    const t = setInterval(
      () => setI((v) => (v + 1) % activeImages.length),
      6000,
    );
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, activeImages.length]);

  /* ✅ preload تصویر بعدیِ چرخش (فقط یک تصویر) */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const next = activeImages[(i + 1) % activeImages.length];
    if (next && next !== activeSrc) {
      const img = new window.Image();
      img.src = next;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, activeTab]);

  /* ❌ حذف: idle-preload همه تب‌های دیگر (~22MB دانلود در موبایل)
   *    این کار باعث می‌شد در first load، ۱۰ تصویر ۲.۲MB هرکدام دانلود شود.
   *    در آینده که عکس‌ها از WP می‌آیند، این بار بسیار سنگین‌تر می‌شد.
   *    اگر نیاز به preload شد، فقط on-hover/intent پیش‌بارگذاری می‌کنیم. */

  return (
    <div className="absolute inset-0 bg-white">
      {activeSrc && (
        <Image
          key={activeSrc}
          src={activeSrc}
          alt=""
          fill
          /* ✅ sizes درست: نه 100vw ثابت، بلکه responsive بر اساس viewport
           *    موبایل: تمام عرض
           *    تبلت: ~85% عرض (ns-container padding)
           *    دسکتاپ: ~1280px max-width container */
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 85vw, 1280px"
          /* ✅ priority: next/image خودش LCP را preload می‌کند
           *    نیازی به <link rel="preload"> دستی در page.tsx نیست */
          priority
          quality={80}
          /* ✅ placeholder blur برای UX بهتر (اگر تصویر base64 small داشتیم)
           *    بدون blurHash چون تصاویر تستی هستند */
          className="object-contain object-top"
        />
      )}
    </div>
  );
}