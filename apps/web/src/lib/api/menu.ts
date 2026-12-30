// src/lib/api/menu.ts
import { buildApiUrl } from "./config";
import type { MenuItem } from "@/types/menu";

/**
 * دریافت منو از WordPress
 * - اگر WP در دسترس نبود: آرایه خالی برمی‌گرداند
 * - کش ISR: ۱ ساعت
 * - Timeout: ۳ ثانیه
 * - ✅ فقط در runtime لاگ می‌زند (نه در build time)
 */

/* تشخیص phase: در build-time نباید لاگ بزنیم چون WP در دسترس نیست طبیعی است */
const isBuildPhase =
  typeof process !== "undefined" &&
  process.env.NEXT_PHASE === "phase-production-build";

export async function getMenus(slug: string): Promise<MenuItem[]> {
  try {
    const res = await fetch(buildApiUrl(`/nextsafar/v1/menus/${slug}`), {
      next: { revalidate: 3600 }, // ISR 1 ساعته
      signal: AbortSignal.timeout(3000),
    });

    if (!res.ok) {
      // ✅ فقط در runtime لاگ بزن، نه در build time
      if (!isBuildPhase) {
        console.warn(`[menus] ${slug}: WP returned ${res.status}`);
      }
      return [];
    }

    const data = await res.json();
    const items: MenuItem[] = Array.isArray(data) ? data : (data?.items ?? []);
    return items;
  } catch {
    // ✅ فقط در runtime لاگ بزن، نه در build time
    if (!isBuildPhase) {
      console.warn(`[menus] ${slug}: unavailable`);
    }
    return [];
  }
}