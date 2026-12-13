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
  items = next;
  localVersion++;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
  syncToServer(next);
}

/* ═══ همگام‌سازی با سرور ═══
   - درخواست‌های همزمان drop نمی‌شوند: آخرین state در صف می‌ماند و بعد از اتمام ارسال می‌شود
   - پاسخ merge سرور فقط وقتی اعمال می‌شود که local از شروع POST تغییر نکرده باشد
   - retry با backoff، بدون recursion */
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

/* ═══ دریافت از سرور — یک‌بار در هر session ═══
   ابتدا merge push آیتم‌های محلی (شامل مهمان) → پاسخ authoritative سرور → جایگزینی کامل */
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

/* ═══ toggle با متادیتا ═══ */
export function toggleFavorite(key: string, meta?: FavMeta) {
  const cur = readItems();
  const exists = cur.some((i) => i.key === key);

  const next = exists
    ? cur.filter((i) => i.key !== key)
    : [
        ...cur,
        {
          key,
          ts: Date.now(),
          source: meta?.source ?? "",
          title: meta?.title ?? "",
          image: meta?.image ?? null,
          url: meta?.url ?? null,
        },
      ];

  write(next);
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
  const favs = store.map((i) => i.key);
  const has = (id: string) => favs.includes(id);
  return { favs, items: store, toggle: toggleFavorite, has };
}