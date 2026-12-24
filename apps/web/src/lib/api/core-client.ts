/** coreFetch — مثل wpFetch ولی برای Node.js Core (کلاینت: پروکسی /api/core، سرور: مستقیم) */
export function coreApiUrl(path: string): string {
  const n = path.startsWith("/") ? path : `/${path}`;
  if (typeof window !== "undefined") return `/api/core${n}`;
  const base = process.env.CORE_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
  return `${base.replace(/\/$/, "")}${n}`;
}

export async function coreFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(coreApiUrl(path), {
    ...init,
    signal: init?.signal ?? AbortSignal.timeout(15000),
  });
}
