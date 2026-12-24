"use client";

import { Search, ChevronDown, X } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { GUIDE_SORT_OPTIONS, type GuideSortKey } from "../constants";

interface GuideToolbarProps {
  filteredCount: number;
  totalCount: number;
  query: string;
  onQueryChange: (q: string) => void;
  sortBy: GuideSortKey;
  onSortChange: (s: GuideSortKey) => void;
  itemLabel?: string;
}

/**
 * تولبار مجله‌ای راهنمای سفر — شمارنده + جستجوی زنده + مرتب‌سازی
 * (بدون فیلتر و تغییر نمای گرید/لیست — متفاوت از ListingToolbar)
 */
export default function GuideToolbar({
  filteredCount,
  totalCount,
  query,
  onQueryChange,
  sortBy,
  onSortChange,
  itemLabel = "راهنمای سفر",
}: GuideToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap mb-5 md:mb-6">
      {/* ═══ شمارنده ═══ */}
      <h1 className="text-base md:text-lg font-extrabold text-text-strong">
        <span className="text-primary">{faDigits(filteredCount)}</span>{" "}
        <span className="text-text-strong">{itemLabel}</span>
        {query && filteredCount !== totalCount && (
          <span className="text-text-muted text-xs font-normal mr-2">
            (از {faDigits(totalCount)})
          </span>
        )}
      </h1>

      {/* ═══ جستجوی زنده + مرتب‌سازی ═══ */}
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <div className="relative flex-1 sm:flex-none sm:w-64">
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="جستجوی راهنمای سفر..."
            aria-label="جستجوی راهنمای سفر"
            className="w-full h-10 ps-3 pe-9 rounded-md border border-border bg-white text-xs font-bold text-text-strong outline-none hover:border-primary focus:border-primary transition placeholder:font-normal placeholder:text-text-muted"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="پاک کردن جستجو"
              className="absolute end-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-text-muted hover:text-danger transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <Search className="absolute end-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
          )}
        </div>

        <div className="relative shrink-0">
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as GuideSortKey)}
            aria-label="مرتب‌سازی"
            className="appearance-none h-10 pe-8 ps-3 rounded-md border border-border bg-white text-xs font-bold text-text-strong hover:border-primary transition cursor-pointer focus:outline-none focus:border-primary"
          >
            {GUIDE_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-text-muted absolute end-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>
    </div>
  );
}
