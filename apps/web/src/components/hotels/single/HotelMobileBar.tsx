"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Heart, Share2, Phone, ChevronUp, MessageCircle } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { useFavorites } from "@/lib/favorites";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useOptionalMobileDock, useDockSlot } from "@/components/layout/MobileDock/use-mobile-dock";
import DockSheet from "@/components/layout/MobileDock/DockSheet";
import { SUPPORT, hasWhatsapp, whatsappHref } from "@/lib/constants/support";
import type { Hotel } from "@/types/hotel";

interface Props {
  hotel: Hotel;
  startingPrice?: number;
}

export default function HotelMobileBar({ hotel, startingPrice }: Props) {
  const { has, toggle } = useFavorites();
  const isMobile = useMediaQuery("(max-width: 1023px)");
  const dock = useOptionalMobileDock();
  const setBookingActive = dock?.setBookingActive;
  const mainEl = useDockSlot("main");

  const [isVisible, setIsVisible] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const isFavorite = has(`hotel-${hotel.id}`);

  useEffect(() => {
    const handleScroll = () => setIsVisible(window.scrollY > 400);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const active = isMobile && isVisible;
  useEffect(() => {
    setBookingActive?.(active);
    return () => setBookingActive?.(false);
  }, [active, setBookingActive]);

  const handleShare = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: hotel.title, url: window.location.href }); } catch {}
    } else {
      await navigator.clipboard.writeText(window.location.href);
    }
  };

  const actionCls =
    "flex flex-col items-center gap-1.5 p-3 rounded-[10px] bg-bg-sec/50 hover:bg-primary/5 transition";

  const bar = (
    <div className="flex h-full items-center gap-2 px-3">
      <button
        type="button"
        onClick={() => setShowActions(true)}
        aria-label="اقدامات بیشتر"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-bg-sec/60 text-text hover:bg-bg-sec transition"
      >
        <ChevronUp className="w-4 h-4" />
      </button>

      <div className="flex-1 min-w-0">
        <div className="text-[10px] text-text-muted">شروع قیمت از</div>
        <div className="flex items-baseline gap-1">
          {startingPrice ? (
            <>
              <span className="text-base font-black text-primary">{faDigits(startingPrice.toLocaleString("en-US"))}</span>
              <span className="text-[10px] text-text-muted">تومان</span>
            </>
          ) : (
            <span className="text-sm font-black text-primary">استعلام قیمت</span>
          )}
        </div>
      </div>

      <a
        href={`tel:${SUPPORT.phoneIntl}`}
        className="flex shrink-0 items-center gap-1.5 rounded-[10px] bg-primary px-4 py-3 text-sm font-black text-white shadow-lg transition hover:bg-primary-dark"
      >
        <Phone className="w-4 h-4" />
        رزرو
      </a>
    </div>
  );

  return (
    <>
      {/* v2: جایگزینی نویگیشن داخل باکس اصلی داک */}
      {active && dock && mainEl && createPortal(bar, mainEl)}

      {/* بدون داک: fallback نوار ثابت قدیمی */}
      {active && !dock && (
        <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-border bg-white shadow-2xl">
          <div className="ns-container py-2">{bar}</div>
        </div>
      )}

      <DockSheet open={showActions} onClose={() => setShowActions(false)} title="اقدامات بیشتر">
        <div className="grid grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => toggle(`hotel-${hotel.id}`, { source: "hotels", title: hotel.title, image: hotel.image, url: `/hotels/${hotel.slug}` })}
            className={actionCls}
          >
            <Heart className={`w-5 h-5 ${isFavorite ? "fill-danger text-danger" : "text-text"}`} />
            <span className="text-[10px] font-bold text-text-strong">{isFavorite ? "ذخیره شده" : "ذخیره"}</span>
          </button>
          <button type="button" onClick={handleShare} className={actionCls}>
            <Share2 className="w-5 h-5 text-text" />
            <span className="text-[10px] font-bold text-text-strong">اشتراک</span>
          </button>
          <a href={`tel:${SUPPORT.phoneIntl}`} className={actionCls}>
            <Phone className="w-5 h-5 text-text" />
            <span className="text-[10px] font-bold text-text-strong">تماس</span>
          </a>
          {hasWhatsapp() && (
            <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className={actionCls}>
              <MessageCircle className="w-5 h-5 text-text" />
              <span className="text-[10px] font-bold text-text-strong">واتس‌اپ</span>
            </a>
          )}
        </div>
      </DockSheet>
    </>
  );
}
