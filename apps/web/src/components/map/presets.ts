/**
 * Preset های از پیش تعریف شده برای NextSafarMap
 * هر preset یک پیکربندی خاص برای یک نوع نقشه است.
 */

import type { NextSafarMapProps } from "./NextSafarMap";

export type MapPreset = "hotels" | "trip" | "nearby" | "listing";

export const MAP_PRESETS: Record<MapPreset, Partial<NextSafarMapProps>> = {
  hotels: {
    markerStyle: "pill",
    showControls: false,
    showFullscreen: false,
    scrollWheelZoom: false,
    fitBounds: true,
    flyOnActive: true,
    padding: [50, 50],
    maxZoom: 14,
    zoom: 12,
  },
  trip: {
    markerStyle: "numbered",
    showControls: true, 
    showFullscreen: true,
    scrollWheelZoom: true,
    fitBounds: true,
    flyOnActive: false,
    hoverOnlyStyle: true,
    padding: [40, 40],
    maxZoom: 16,
    zoom: 12,
  },
  nearby: {
    markerStyle: "category",
    showControls: false,
    showFullscreen: false,
    scrollWheelZoom: false,
    dragging: false,
    fitBounds: false,
    zoom: 14,
  },
  listing: {
    markerStyle: "category",
    showControls: true,
    showFullscreen: true,
    scrollWheelZoom: true,
    fitBounds: true,
    flyOnActive: true,
    padding: [50, 50],
    maxZoom: 14,
    zoom: 5,
  },
};