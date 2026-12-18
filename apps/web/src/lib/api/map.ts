import type { NearbyResponse, TripEntity } from "@/types/map";
import { wpFetch } from "./wp-client";

/* ═══ گسترش NearbyResponse برای شامل کردن has_center ═══ */
export interface NearbyResponseFull extends NearbyResponse {
  has_center: boolean;
}

/* ═══════════════════════════════════════════════════════════
   ✅ تنظیمات کاشی از بک‌اند + کش مرورگر ۱ ساعته
═══════════════════════════════════════════════════════ */
export interface MapTileConfig {
  provider: string;
  tile_url: string;
  fallback_url: string;
  attribution: string;
  max_zoom: number;
}

let tileCfg: MapTileConfig | null = null;

export async function getMapConfig(): Promise<MapTileConfig> {
  if (tileCfg) return tileCfg;

  const fallback: MapTileConfig = {
    provider: "osm",
    tile_url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    fallback_url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "© OpenStreetMap contributors",
    max_zoom: 19,
  };

  try {
    const raw = localStorage.getItem("ns_map_cfg");
    if (raw) {
      const p = JSON.parse(raw);
      if (p?.cfg && p.ts && Date.now() - p.ts < 3_600_000) {
        tileCfg = p.cfg as MapTileConfig;
        return tileCfg;
      }
    }
  } catch {}

  try {
    const res = await wpFetch("nextsafar/v1/map/config", {
      cache: "no-store",
    });
    if (res.ok) {
      const cfg = (await res.json()) as MapTileConfig;
      tileCfg = cfg;
      try {
        localStorage.setItem("ns_map_cfg", JSON.stringify({ ts: Date.now(), cfg }));
      } catch {}
      return cfg;
    }
  } catch {}

  return fallback;
}

/* ═══ موجودیت‌ها از refs مستقیم ═══ */
export async function getTripEntities(
  refs: { type: string; slug: string }[],
): Promise<TripEntity[]> {
  if (!refs.length) return [];
  const q = refs.map((r) => `${r.type}:${r.slug}`).join(",");
  try {
    const res = await wpFetch(`nextsafar/v1/map/entities?refs=${encodeURIComponent(q)}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.entities ?? [];
  } catch {
    return [];
  }
}

/* ═══ ✅ getPlanEntities — دریافت موجودیت‌های یک برنامه سفر ═══ */
export async function getPlanEntities(planId: number): Promise<TripEntity[]> {
  if (!planId) return [];
  try {
    const res = await wpFetch(`nextsafar/v1/map/plan-entities?plan_id=${planId}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.entities ?? [];
  } catch {
    return [];
  }
}

/* ═══ مختصات یک پست ═══ */
export async function getPostCoords(
  postType: string,
  slug: string,
): Promise<{ lat: number; lng: number } | null> {
  try {
    const res = await wpFetch(
      `nextsafar/v1/map/coords?post_type=${postType}&slug=${encodeURIComponent(slug)}`,
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.has_coords ? { lat: data.lat, lng: data.lng } : null;
  } catch {
    return null;
  }
}

/* ═══ مکان‌های نزدیک ═══ */
export async function getNearbyPlaces(params: {
  lat: number;
  lng: number;
  radius?: number;
  types?: string[];
  exclude?: number;
  limit?: number;
}): Promise<NearbyResponseFull | null> {
  const q = new URLSearchParams({
    lat: String(params.lat),
    lng: String(params.lng),
    radius: String(params.radius ?? 5),
    types: (params.types ?? []).join(","),
    exclude: String(params.exclude ?? 0),
    limit: String(params.limit ?? 12),
  });
  try {
    const res = await wpFetch(`nextsafar/v1/map/nearby?${q}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/* ═══ کش برای مکان‌های نزدیک ═══ */
const nearbyCache = new Map<string, { ts: number; data: NearbyResponseFull }>();
const CACHE_TTL = 60 * 60 * 1000;

export async function getCachedNearbyPlaces(params: {
  lat: number;
  lng: number;
  radius?: number;
  types?: string[];
  exclude?: number;
  limit?: number;
}): Promise<NearbyResponseFull | null> {
  const key = `${params.lat},${params.lng},${params.radius},${params.types?.join(",")}`;
  const cached = nearbyCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached.data;
  }

  const data = await getNearbyPlaces(params);
  if (data) {
    nearbyCache.set(key, { ts: Date.now(), data });
  }
  return data;
}

/* ═══ ✅ getNearbyForPost — مکان‌های نزدیک برای یک پست ═══
 *  استفاده در: NearbyPlacesSection.tsx, PostNearbyMap.tsx
 *  امضا: ({ postType, slug, radius?, limit? }) => Promise<NearbyResponseFull | null> */
export async function getNearbyForPost(params: {
  postType: string;
  slug: string;
  radius?: number;
  limit?: number;
  types?: string[];
}): Promise<NearbyResponseFull | null> {
  const { postType, slug, radius = 5, limit = 12, types } = params;
  if (!slug) return null;

  // مرحله ۱: مختصات پست
  const coords = await getPostCoords(postType, slug);
  if (!coords) return null;

  // مرحله ۲: مکان‌های نزدیک با کش
  return getCachedNearbyPlaces({
    lat: coords.lat,
    lng: coords.lng,
    radius,
    limit,
    types,
  });
}