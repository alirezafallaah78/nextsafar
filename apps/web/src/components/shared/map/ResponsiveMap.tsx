"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Map as MapIcon } from "lucide-react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useDockExclusiveSlot, useOptionalMobileDock } from "@/components/layout/MobileDock/use-mobile-dock";
import ListingMap from "./ListingMap";
import MapModal from "./MapModal";
import type { ListingMapPoint } from "./types";

interface ResponsiveMapProps {
  points: ListingMapPoint[];
  title?: string;
  itemLabel?: string;
  desktopHeight?: number;
  showDesktopControls?: boolean;
  mobileButtonLabel?: string;
  activeKey?: string | null;
  onPointClick?: (key: string) => void;
  onPointHover?: (key: string | null) => void;
  className?: string;
}

export default function ResponsiveMap({
  points, title = "نقشه", itemLabel = "مکان", desktopHeight = 300,
  mobileButtonLabel = "مشاهده روی نقشه", activeKey, onPointClick, onPointHover, className = "",
}: ResponsiveMapProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const isMobile = useMediaQuery("(max-width: 1023px)");
  const dock = useOptionalMobileDock();
  const contextEl = useDockExclusiveSlot("map");

  if (!points || points.length === 0) return null;

  if (isMobile) {
    return (
      <>
        {dock && contextEl && createPortal(
          <button type="button" onClick={() => setIsModalOpen(true)} className="ns-dock-pill" aria-label={`نمایش ${title}`}>
            <MapIcon className="w-4 h-4 text-primary" />
            <span>نقشه</span>
          </button>,
          contextEl
        )}

        {!dock && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            aria-label={`نمایش ${title}`}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-4 py-2.5 bg-primary text-white rounded-full shadow-xl shadow-primary/30 hover:scale-105 active:scale-95 transition-all duration-200"
          >
            <MapIcon className="w-4 h-4" />
            <span className="font-bold text-sm whitespace-nowrap">{mobileButtonLabel}</span>
          </button>
        )}

        <MapModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          points={points}
          title={title}
          itemLabel={itemLabel}
          onPointClick={onPointClick}
        />
      </>
    );
  }

  return (
    <div className={className}>
      <ListingMap points={points} height={desktopHeight} activeKey={activeKey} onPointClick={onPointClick} onPointHover={onPointHover} />
    </div>
  );
}
