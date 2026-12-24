"use client";

import { memo, useMemo } from "react";
import NextSafarMap from "@/components/map/NextSafarMap";
import type { MapPoint } from "@/components/map/renderers";
import type { TripEntity } from "@/types/map";

interface TripMapPanelProps {
  /** همهٔ موجودیت‌های لیست با همان ترتیب لیست — بدون‌مختصات‌ها اینجا فیلتر می‌شوند */
  entities: TripEntity[];
  center?: { lat: number; lng: number } | null;
  hover?: string | null;
}

function TripMapPanel({ entities, center, hover }: TripMapPanelProps) {
  /* ✅ هویت پایدار + شماره مارکر دقیقاً برابر شماره آیتم در لیست */
  const points = useMemo<MapPoint[]>(() => {
    const pts: MapPoint[] = [];
    entities.forEach((e, idx) => {
      if (e.lat == null || e.lng == null) return;
      pts.push({
        key: e.slug, lat: e.lat, lng: e.lng,
        title: e.title, type: e.type, url: e.url, index: idx,
      });
    });
    return pts;
  }, [entities]);

  return (
    <NextSafarMap
      preset="trip"
      points={points}
      center={center ?? null}
      hoverKey={hover || undefined}
      height="100%"
      className="h-full min-h-[320px]"
    />
  );
}

export default memo(TripMapPanel);