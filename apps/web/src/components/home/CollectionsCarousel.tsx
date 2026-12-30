"use client";
import CarouselButton from "@/components/ui/CarouselButton";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CollectionCard } from "@/components/shared/cards";

interface CollectionItem {
  id: number;
  name: string;
  slug: string;
  image: string | null;
  count: number;
  country?: string;
}

export default function CollectionsCarousel({
  items,
}: {
  items: CollectionItem[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft);
    setCanPrev(pos > 4);
    setCanNext(pos < max - 4);
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const isRTL = document.documentElement.dir === "rtl";
    const amount = el.clientWidth * 0.9;
    el.scrollBy({ left: (isRTL ? -dir : dir) * amount, behavior: "smooth" });
  };

  return (
    <div className="relative">
      {mounted && (
        <>
          <CarouselButton variant="rail" dir="prev" onClick={() => scroll(-1)} disabled={!canPrev} label="قبلی" />
          <CarouselButton variant="rail" dir="next" onClick={() => scroll(1)} disabled={!canNext} label="بعدی" />
        </>
      )}

      <div
        ref={ref}
        className="flex gap-4 md:gap-5 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-2"
      >
        {items.map((item, index) => (
          <CollectionCard
            key={item.id}
            slug={item.slug}
            name={item.name}
            image={item.image}
            count={item.count}
            country={item.country}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}