import type { MenuItem } from "@/types/menu";

export type DockSlotName = "context" | "main";

export interface MobileDockContextValue {
  ready: boolean;
  visible: boolean;
  menuItems: MenuItem[];
  contextEl: HTMLElement | null;
  mainEl: HTMLElement | null;
  contextOccupied: boolean;
  bookingActive: boolean;
  setBookingActive: (v: boolean) => void;
  registerContext: (id: string) => () => void;
  attachMain: (el: HTMLElement | null) => void;
  attachContext: (el: HTMLElement | null) => void;
  pillOwners: Record<string, string>;
  claimPill: (kind: string, id: string) => () => void;
  servicesOpen: boolean;
  supportOpen: boolean;
  openServices: () => void;
  openSupport: () => void;
  closeSheets: () => void;
}
