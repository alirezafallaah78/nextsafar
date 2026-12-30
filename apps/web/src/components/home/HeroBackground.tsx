"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import DesktopHeroImage from "@/components/shared/hero/DesktopHeroImage";
import { HERO_TABS } from "@/lib/constants/hero-images";
import { useHeroPrefetch } from "@/hooks/use-hero-prefetch";

/**
 * پس‌زمینه هیرو صفحه اصلی — هماهنگ با تب‌های جستجو
 * - موبایل: صفر دانلود (ظرف هیرو display:none است)
 * - دسکتاپ: تصویر تب فعال فوری + بقیه تب‌ها بعد از load در زمان بیکاری prefetch می‌شوند
 * - تعویض تب: از کش → آنی، با فید نرم ۳۰۰ms
 */
export default function HeroBackground({ activeTab }: { activeTab: string }) {
  const [i, setI] = useState(0);

  const activeImages = HERO_TABS[activeTab]?.images ?? [];
  const activeSrc = activeImages[i % (activeImages.length || 1)] ?? "";

  /* ✅ prefetch همه‌ی هیروهای تب‌ها، بعد از لود کامل صفحه و در زمان بیکاری */
  const allHeroes = useMemo(
    () => Object.values(HERO_TABS).flatMap((t) => t.images),
    [],
  );
  useHeroPrefetch(allHeroes, { skip: activeSrc ? [activeSrc] : [] });

  /* ✅ چرخش خودکار فقط وقتی تب فعال بیش از یک تصویر دارد */
  useEffect(() => {
    setI(0);
    if (activeImages.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % activeImages.length), 6000);
    return () => clearInterval(t);
  }, [activeTab, activeImages.length]);

  /* رندر اول بدون فید تا LCP عقب نیفتد؛ تعویض‌های بعدی فید نرم */
  const firstRender = useRef(true);
  useEffect(() => {
    firstRender.current = false;
  }, []);

  if (!activeSrc) return <div className="absolute inset-0 bg-white" />;

  return (
    <div className="absolute inset-0 bg-white">
      <div
        key={activeSrc}
        className={`absolute inset-0 ${firstRender.current ? "" : "ns-hero-fade"}`}
      >
        <DesktopHeroImage src={activeSrc} alt="" fit="contain" position="top" />
      </div>
    </div>
  );
}
