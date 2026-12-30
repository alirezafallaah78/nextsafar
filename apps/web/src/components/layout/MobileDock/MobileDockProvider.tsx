"use client";
import {
  createContext, useCallback, useEffect, useMemo, useRef, useState,
} from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useScrollDirection } from "@/hooks/use-scroll-direction";
import { useKeyboardOpen } from "@/hooks/use-keyboard-open";
import type { MenuItem } from "@/types/menu";
import type { MobileDockContextValue } from "./types";

export const MobileDockContext = createContext<MobileDockContextValue | null>(null);

const HIDE_AFTER = 220;

export function MobileDockProvider({
  menuItems,
  children,
}: {
  menuItems: MenuItem[];
  children: React.ReactNode;
}) {
  const isMobile = useMediaQuery("(max-width: 1023px)", { defaultMatches: false });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const ready = mounted && isMobile;

  const [mainEl, setMainEl] = useState<HTMLElement | null>(null);
  const [contextEl, setContextEl] = useState<HTMLElement | null>(null);
  const attachMain = useCallback((el: HTMLElement | null) => setMainEl(el), []);
  const attachContext = useCallback((el: HTMLElement | null) => setContextEl(el), []);

  const ids = useRef<Set<string>>(new Set());
  const [contextCount, setContextCount] = useState(0);
  const registerContext = useCallback((id: string) => {
    ids.current.add(id);
    setContextCount(ids.current.size);
    return () => {
      ids.current.delete(id);
      setContextCount(ids.current.size);
    };
  }, []);

  // ── مالکیت قرص‌ها: از هر kind فقط یک instance قرص می‌سازد (رفع نقشهٔ تکراری) ──
  const [pillOwners, setPillOwners] = useState<Record<string, string>>({});
  const claimPill = useCallback((kind: string, id: string) => {
    setPillOwners((prev) => (prev[kind] ? prev : { ...prev, [kind]: id }));
    return () => {
      setPillOwners((prev) => {
        if (prev[kind] !== id) return prev;
        const next = { ...prev };
        delete next[kind];
        return next;
      });
    };
  }, []);

  const [bookingActive, setBookingActive] = useState(false);

  const [servicesOpen, setServicesOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const openServices = useCallback(() => { setSupportOpen(false); setServicesOpen(true); }, []);
  const openSupport = useCallback(() => { setServicesOpen(false); setSupportOpen(true); }, []);
  const closeSheets = useCallback(() => { setServicesOpen(false); setSupportOpen(false); }, []);

  const [overlayLocked, setOverlayLocked] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const check = () => {
      setOverlayLocked(
        document.body.style.overflow === "hidden" ||
        document.documentElement.style.overflow === "hidden"
      );
    };
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.body, { attributes: true, attributeFilter: ["style", "class"] });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    return () => mo.disconnect();
  }, [ready]);

  const keyboardOpen = useKeyboardOpen();
  const { direction, y } = useScrollDirection();
  const scrollHidden = direction === "down" && y > HIDE_AFTER;
  const sheetOpen = servicesOpen || supportOpen;

  const visible = ready && !keyboardOpen && !overlayLocked && !sheetOpen && !scrollHidden;
  const contextOccupied = contextCount > 0;

  useEffect(() => {
    const root = document.documentElement;
    if (!ready) {
      root.style.setProperty("--ns-dock-h", "0px");
      return;
    }
    const extra = contextOccupied && !bookingActive ? 52 : 0;
    root.style.setProperty(
      "--ns-dock-h",
      `calc(74px + env(safe-area-inset-bottom, 0px) + ${extra}px)`
    );
    return () => root.style.setProperty("--ns-dock-h", "0px");
  }, [ready, contextOccupied, bookingActive]);

  const value = useMemo<MobileDockContextValue>(
    () => ({
      ready, visible, menuItems,
      contextEl, mainEl, contextOccupied,
      bookingActive, setBookingActive, registerContext,
      attachMain, attachContext,
      pillOwners, claimPill,
      servicesOpen, supportOpen, openServices, openSupport, closeSheets,
    }),
    [ready, visible, menuItems, contextEl, mainEl, contextOccupied,
     bookingActive, registerContext, attachMain, attachContext,
     pillOwners, claimPill, servicesOpen, supportOpen,
     openServices, openSupport, closeSheets]
  );

  return (
    <MobileDockContext.Provider value={value}>
      {children}
    </MobileDockContext.Provider>
  );
}
