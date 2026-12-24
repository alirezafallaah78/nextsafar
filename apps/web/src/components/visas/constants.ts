import type { Visa } from "@/types/visa";
export const VISA_SORT_OPTIONS = [
  { value: "popular", label: "پیشنهادی" },
  { value: "newest", label: "جدیدترین" },
  { value: "price_asc", label: "ارزان‌ترین" },
  { value: "price_desc", label: "گران‌ترین" },
];
export type VisaSortKey = "popular" | "newest" | "price_asc" | "price_desc";
export type ViewMode = "grid" | "list";
export interface VisaFiltersState { search: string; categories: string[]; }
export const sortVisas = (visas: Visa[], sortBy: VisaSortKey): Visa[] => {
  const arr = [...visas];
  switch (sortBy) {
    case "price_asc": return arr.sort((a, b) => (a.price_min ?? Number.MAX_SAFE_INTEGER) - (b.price_min ?? Number.MAX_SAFE_INTEGER));
    case "price_desc": return arr.sort((a, b) => (b.price_min ?? 0) - (a.price_min ?? 0));
    case "newest": return arr.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
    default: return arr;
  }
};
