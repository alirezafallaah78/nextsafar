import type { Guide } from "@/types/guide";

/* ═══ گزینه‌های مرتب‌سازی مخصوص راهنمای سفر (مجله‌ای — بدون قیمت/امتیاز) ═══ */
export const GUIDE_SORT_OPTIONS = [
  { value: "newest", label: "جدیدترین" },
  { value: "oldest", label: "قدیمی‌ترین" },
  { value: "title", label: "عنوان (الفبا)" },
] as const;

export type GuideSortKey = "newest" | "oldest" | "title";
export const DEFAULT_GUIDE_SORT: GuideSortKey = "newest";

export const sortGuides = (guides: Guide[], sortBy: GuideSortKey): Guide[] => {
  const arr = [...guides];
  switch (sortBy) {
    case "oldest":
      return arr.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
    case "title":
      return arr.sort((a, b) => a.title.localeCompare(b.title, "fa"));
    default:
      return arr.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  }
};
