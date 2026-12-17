import type { ApiTour, ApiTourDate } from "@/types/tour";

export type KindKey = "ALL" | "SINGLE" | "COMBINED" | "CRUISE" | "TRAIN";
export interface KindTheme { label: string; a: string; b: string; c: string }
export const KIND_THEME: Record<KindKey, KindTheme> = {
  ALL:      { label: "همه تورها",  a: "#0e5563", b: "#22d3ee", c: "#f59e0b" },
  SINGLE:   { label: "تور تکی",    a: "#065f46", b: "#10b981", c: "#a3e635" },
  COMBINED: { label: "تور ترکیبی", a: "#4c1d95", b: "#d946ef", c: "#f59e0b" },
  CRUISE:   { label: "کشتی کروز",  a: "#0c4a6e", b: "#38bdf8", c: "#22d3ee" },
  TRAIN:    { label: "قطار",       a: "#7c2d12", b: "#f59e0b", c: "#ef4444" },
};
export const CUR_LABEL: Record<string, string> = { IRR: "تومان", USD: "دلار", EUR: "یورو", AED: "درهم", TRY: "لیر", GBP: "پوند" };
export const RATE_ROWS = [
  { k: "double", label: "دبل / نفر" }, { k: "single", label: "سنگل" }, { k: "extraBed", label: "تخت اضافه" },
  { k: "childNoBed", label: "کودک بدون تخت" }, { k: "infant", label: "نوزاد" },
] as const;
export const SEG_LABEL: Record<string, string> = { FLIGHT: "پرواز", HOTEL: "هتل", TRANSFER: "ترانسفر", TRAIN: "قطار", CRUISE: "کروز" };

export const jalali = (iso: string) => new Date(iso).toLocaleDateString("fa-IR");
export function countdown(now: number, iso: string) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}
export const activeDates = (t: ApiTour): ApiTourDate[] =>
  (t.dates || []).filter((d) => d.status === "ACTIVE" && new Date(d.startDate).getTime() > Date.now())
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
export const currenciesOf = (t: ApiTour): string[] => [t.primaryCurrency || "IRR", ...(t.secondaryCurrency ? [t.secondaryCurrency] : [])];
export function rateOf(t: ApiTour, d: ApiTourDate | undefined, cur: string, k: string): number {
  const cp = d?.computedPrices?.[cur] as Record<string, number | undefined> | undefined;
  let base = Number(cp?.[k]) || 0;
  if (!base && k === "double") base = Number(d?.adultPrice) || 0;
  if (!base && k === "single") base = Number(d?.singlePrice) || 0;
  if (!base && k === "childNoBed") base = Number(d?.childPrice) || 0;
  if (!base && k === "infant") base = Number(d?.infantPrice) || 0;
  const disc = Number(t.discounts?.[cur]) || 0;
  return Math.round(base * (1 - disc / 100));
}
export function routeStops(t: ApiTour): string[] {
  if (t.tourKind === "COMBINED") return (t.places || []).map((p) => p.destination?.name || p.label || "").filter(Boolean);
  if (t.tourKind === "CRUISE" || t.tourKind === "TRAIN") {
    const segs = (t.cruiseSegments || []).map((s) => s.destinationText || s.label || SEG_LABEL[s.kind] || "").filter(Boolean);
    return [t.vehicle?.name || "", ...segs].filter(Boolean);
  }
  return [t.destination?.name || ""].filter(Boolean);
}
