/**
 * wpFetch — fetch هوشمند برای WordPress API
 * 
 * - در کلاینت: از پروکسی `/api/wp` استفاده می‌کند (امنیت + CORS حل شده)
 * - در سرور: مستقیم به WP می‌زند (عملکرد بهتر)
 * 
 * استفاده:
 *   const res = await wpFetch('wp/v2/hotels?per_page=10')
 *   const res = await wpFetch('nextsafar/v1/map/config')
 */

import { buildApiUrl } from "./config";

export function wpApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  
  // در کلاینت: از پروکسی Next.js استفاده کن
  if (typeof window !== "undefined") {
    return `/api/wp${normalizedPath}`;
  }
  
  // در سرور: مستقیم به WP بزن
  return buildApiUrl(normalizedPath);
}

export async function wpFetch(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const url = wpApiUrl(path);
  return fetch(url, {
    ...init,
    // timeout 8 ثانیه برای جلوگیری از hang
    signal: init?.signal ?? AbortSignal.timeout(8000),
  });
}