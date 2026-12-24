"use client";
import { useSyncExternalStore } from "react";

const KEY = "ns_fav_hotels";

export interface FavMeta {
  source: string;
  title: string;
  image: string | null;
  url: string | null;
}

export interface FavItem extends FavMeta {
  key: string;
  ts: number;
  deleted?: boolean;
}

let items: FavItem[] | null = null;
const listeners = new Set<() => void>();
const SERVER_SNAPSHOT: FavItem[] = [];

/* نسخه‌ی محلی state — برای جلوگیری از clobber شدن toggleهای جدید توسط پاسخ سرور */
let localVersion = 0;

function readItems(): FavItem[] {
  if (items) return items;
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    items = Array.isArray(raw) ? raw : [];
  } catch {
    items = [];
  }
  return items;
}

function write(next: FavItem[]) {
  // tombstoneهای قدیمی‌تر از ۹۰ روز پاک شوند تا storage بی‌رویه رشد نکند
  const cutoff = Date.now() - 90 * 86400000;
  next = next.filter((i) => !i.deleted || i.ts > cutoff);
  items = next;
  localVersion++;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
  syncToServer(next);
}

/* ═══ همگام‌سازی با سرور ═══ */
let syncing = false;
let pending: FavItem[] | null = null;
const MAX_RETRIES = 3;

async function syncToServer(list: FavItem[]): Promise<void> {
  if (typeof window === "undefined") return;
  if (syncing) {
    pending = list;
    return;
  }
  syncing = true;
  let current: FavItem[] | null = list;

  try {
    while (current) {
      const versionAtStart = localVersion;
      let ok = false;

      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
          const res = await fetch("/api/favorites/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ items: current }),
          });
          if (res.ok) {
            const data = await res.json().catch(() => null);
            if (
              data?.ok &&
              Array.isArray(data.items) &&
              localVersion === versionAtStart
            ) {
              items = data.items as FavItem[];
              try {
                localStorage.setItem(KEY, JSON.stringify(items));
              } catch {}
              listeners.forEach((l) => l());
            }
            ok = true;
            break;
          }
        } catch {}
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        }
      }

      if (!ok) console.warn("[Favorites] sync failed after retries");
      current = pending;
      pending = null;
    }
  } finally {
    syncing = false;
  }
}

/* ═══ دریافت از سرور — یک‌بار در هر session ═══ */
let pullExecuted = false;

export async function pullFromServer(): Promise<void> {
  if (typeof window === "undefined") return;
  if (pullExecuted) return;
  pullExecuted = true;

  try {
    const local = readItems();
    const res = await fetch("/api/favorites/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ items: local }),
    });
    if (!res.ok) return;
    const data = await res.json();
    if (!data?.ok || !Array.isArray(data.items)) return;

    items = data.items as FavItem[];
    localVersion++;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
    listeners.forEach((l) => l());
  } catch (err) {
    console.warn("[Favorites] Pull error:", err);
  }
}

/* ═══ ریست flag برای login مجدد بعد از logout ═══ */
export function resetPullFlag(): void {
  pullExecuted = false;
}

/* ═══ toggle با متادیتا + tombstone (حذفِ sync‌شونده) ═══ */
export function toggleFavorite(key: string, meta?: FavMeta) {
  const cur = readItems();
  const existing = cur.find((i) => i.key === key);
  const isActive = existing && !existing.deleted;

  let next: FavItem[];
  if (isActive) {
    next = cur.map((i) => (i.key === key ? { ...i, deleted: true, ts: Date.now() } : i));
  } else {
    const restored: FavItem = {
      key,
      ts: Date.now(),
      source: meta?.source ?? existing?.source ?? "",
      title: meta?.title ?? existing?.title ?? "",
      image: meta?.image ?? existing?.image ?? null,
      url: meta?.url ?? existing?.url ?? null,
      deleted: false,
    };
    next = existing ? cur.map((i) => (i.key === key ? restored : i)) : [...cur, restored];
  }
  write(next);
}

/* ═══ مهاجرت ذخیره‌های legacy تور (tqx-favs) به store یکپارچه ═══ */
export function migrateLegacyTourIds(legacyKey: string, build: (id: string) => FavMeta | null) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(legacyKey);
    if (!raw) return;
    const ids = JSON.parse(raw);
    localStorage.removeItem(legacyKey);
    if (!Array.isArray(ids) || ids.length === 0) return;
    const cur = readItems();
    const existing = new Set(cur.map((i) => i.key));
    const additions: FavItem[] = [];
    for (const id of ids) {
      const key = `tour-${id}`;
      if (typeof id !== "string" || existing.has(key)) continue;
      const meta = build(id);
      if (!meta) continue;
      additions.push({ key, ts: Date.now(), ...meta, deleted: false });
      existing.add(key);
    }
    if (additions.length) write([...cur, ...additions]);
  } catch {
    try { localStorage.removeItem(legacyKey); } catch {}
  }
}

/* ═══ دسته‌بندی یکپارچه علاقه‌مندی (تحمل نام‌های مفرد/جمع و کلیدهای legacy) ═══ */
const FAV_CAT_MAP: Record<string, string> = {
  hotel: "hotel", hotels: "hotel", site: "hotel", online: "hotel",
  tour: "tour", tours: "tour",
  destination: "destination", destinations: "destination",
  airport: "airport", airports: "airport",
  restaurant: "restaurant", restaurants: "restaurant",
  hospital: "hospital", hospitals: "hospital",
  travelguide: "travelguide", travelguides: "travelguide",
  travelnews: "travelnews", news: "travelnews",
};
export function favCategory(item: { source?: string; key: string }): string {
  const src = String(item.source || "").toLowerCase();
  if (FAV_CAT_MAP[src]) return FAV_CAT_MAP[src];
  const prefix = String(item.key || "").split("-")[0].toLowerCase();
  return FAV_CAT_MAP[prefix] || "other";
}

export function useFavorites() {
  const store = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => readItems(),
    () => SERVER_SNAPSHOT,
  );
  const active = store.filter((i) => !i.deleted);
  const favs = active.map((i) => i.key);
  const has = (id: string) => favs.includes(id);
  return { favs, items: active, toggle: toggleFavorite, has };
}
