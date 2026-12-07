/**
 * fetch با timeout و error handling استاندارد برای همه‌ی درخواست‌های سرور به WP
 * - Timeout پیش‌فرض: ۵ ثانیه
 * - JSON response: خودکار parse
 * - Error: null برمی‌گرداند (caller decide می‌کند)
 * 
 * استفاده:
 *   const data = await wpFetchSafe<MyType>("/nextsafar/v1/stats");
 *   const res = await wpFetchSafe("/wp/v2/hotels", { next: { revalidate: 60 } });
 */

import { buildApiUrl } from "./config";

export async function wpFetchSafe<T = unknown>(
  path: string,
  options: RequestInit & { timeout?: number } = {},
): Promise<T | null> {
  const { timeout = 5000, ...fetchOpts } = options;

  try {
    const res = await fetch(buildApiUrl(path), {
      ...fetchOpts,
      signal: fetchOpts.signal ?? AbortSignal.timeout(timeout),
    });

    if (!res.ok) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[wpFetch] ${path}: ${res.status}`);
      }
      return null;
    }

    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return (await res.json()) as T;
    }
    return (await res.text()) as unknown as T;
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      const name = (err as Error)?.name ?? "Error";
      if (name !== "TimeoutError" && name !== "AbortError") {
        console.warn(`[wpFetch] ${path}: ${name}`);
      }
    }
    return null;
  }
}