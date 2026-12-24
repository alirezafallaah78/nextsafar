import { cache } from "react";
import { cookies } from "next/headers";
import { coreApiUrl } from "@/lib/api/core-client";
import { CORE_AUTH_BASE, SESSION_COOKIE } from "@/lib/api/auth-config";

export interface AuthUser {
  id: string;
  display_name: string;
  phone: string;
  email: string | null;
  avatar: string;
}

/* ═══ خواندن کاربر نشست از سمت سرور ═══ */
export const getSessionUser = cache(async (): Promise<AuthUser | null> => {
  try {
    const store = await cookies(); // ✅ در Next 16 حتماً await
    const token = store.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const res = await fetch(coreApiUrl(`${CORE_AUTH_BASE}/me`), {
      headers: { "x-ns-session": token },
      cache: "no-store",
      signal: AbortSignal.timeout(3000), // ✅ جلوگیری از hang (#31)
    });
    if (!res.ok) return null;

    const data = await res.json();
    return data.ok ? (data.user as AuthUser) : null;
  } catch (e) {
    // ✅ خطای DYNAMIC_SERVER_USAGE هنگام prerender طبیعی است — لاگ نکن
    if ((e as { digest?: string })?.digest === "DYNAMIC_SERVER_USAGE") return null;
    console.error("[getSessionUser]", e);
    return null;
  }
});