"use client";
import { useContext, useEffect, useId } from "react";
import { MobileDockContext } from "./MobileDockProvider";
import type { DockSlotName, MobileDockContextValue } from "./types";

export function useMobileDock(): MobileDockContextValue {
  const ctx = useContext(MobileDockContext);
  if (!ctx) throw new Error("useMobileDock must be used within <MobileDockProvider>");
  return ctx;
}

export function useOptionalMobileDock(): MobileDockContextValue | null {
  return useContext(MobileDockContext);
}

export function useDockSlot(name: DockSlotName): HTMLElement | null {
  const ctx = useOptionalMobileDock();
  const id = useId();
  const ready = ctx?.ready ?? false;
  const register = ctx?.registerContext;

  useEffect(() => {
    if (name !== "context" || !ready || !register) return;
    return register(id);
  }, [name, ready, register, id]);

  if (!ctx) return null;
  return name === "context" ? ctx.contextEl : ctx.mainEl;
}

/**
 * اسلات context با مالکیت انحصاری per-kind.
 * اگر چند instance یک kind (مثلاً «map») mount شوند، فقط اولی قرص می‌سازد.
 */
export function useDockExclusiveSlot(kind: string): HTMLElement | null {
  const ctx = useOptionalMobileDock();
  const id = useId();
  const ready = ctx?.ready ?? false;
  const claim = ctx?.claimPill;
  const register = ctx?.registerContext;
  const currentOwner = ctx?.pillOwners[kind];
  const isOwner = currentOwner === id;

  useEffect(() => {
    if (!ready || !claim) return;
    if (currentOwner && currentOwner !== id) return;
    return claim(kind, id);
  }, [ready, claim, kind, id, currentOwner]);

  useEffect(() => {
    if (!ready || !register || !isOwner) return;
    return register(id);
  }, [ready, register, isOwner, id]);

  return isOwner ? ctx?.contextEl ?? null : null;
}
