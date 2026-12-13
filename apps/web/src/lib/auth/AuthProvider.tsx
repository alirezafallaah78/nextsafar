"use client";
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";
import type { AuthUser } from "./session";
import { resetPullFlag } from "@/lib/favorites";

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({
  initial,
  children,
}: {
  initial: AuthUser | null;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<AuthUser | null>(initial);
  const [loading, setLoading] = useState(false);

  const mounted = useRef(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/auth/me", {
        cache: "no-store",
        credentials: "include",
      });
      if (!r.ok) {
        if (r.status === 401) setUser(null);
        return;
      }
      const data = await r.json();
      setUser(data?.ok ? data.user : null);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;

    if (!initial) {
      refresh();
    }
  }, [initial, refresh]);

  const logout = useCallback(async () => {
    try {
      const r = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      if (!r.ok) {
        console.warn("[Auth] logout request failed:", r.status);
        return;
      }
    } catch (err) {
      console.warn("[Auth] logout network error:", err);
      return;
    }

    setUser(null);
    resetPullFlag();
  }, []);

  return (
    <Ctx.Provider value={{ user, loading, refresh, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}