"use client";

import Select from "@/components/ui/Select";
import { Search, X } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { VISA_SORT_OPTIONS, type VisaSortKey } from "../constants";
import type { VisaCategory } from "@/types/visa";

interface VisaToolbarProps {
  filteredCount: number;
  totalCount: number;
  query: string;
  onQueryChange: (q: string) => void;
  sortBy: VisaSortKey;
  onSortChange: (s: VisaSortKey) => void;
  categories: VisaCategory[];
  /** اسلاگ دسته فعال — رشته خالی یعنی «همه» */
  activeCategory: string;
  onCategoryChange: (slug: string) => void;
}

const tabCls = (active: boolean) =>
  `flex items-center gap-2 px-4 py-2 rounded-md text-xs md:text-sm font-bold whitespace-nowrap shrink-0 transition-all duration-300 cursor-pointer ${
    active ? "bg-primary text-white shadow-md" : "text-text-muted hover:text-primary-dark"
  }`;

const badgeCls = (active: boolean) =>
  `min-w-[20px] h-5 px-1.5 inline-flex items-center justify-center rounded-md text-[10px] font-black ${
    active ? "bg-white/20 text-white" : "bg-white border border-border text-text-subtle"
  }`;

/**
 * تولبار صفحه ویزا — شمارنده + جستجوی زنده + مرتب‌سازی + تبِ دسته‌بندی‌های وردپرس
 * (جایگزین سایدبار فیلتر شد؛ تب‌ها فقط وقتی دسته‌بندی در وردپرس ساخته شده باشد رندر می‌شوند)
 */
export default function VisaToolbar({
  filteredCount,
  totalCount,
  query,
  onQueryChange,
  sortBy,
  onSortChange,
  categories,
  activeCategory,
  onCategoryChange,
}: VisaToolbarProps) {
  const hasFilters = Boolean(query) || Boolean(activeCategory);

  return (
    <div className="mb-5 md:mb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        {/* ═══ شمارنده ═══ */}
        <h1 className="text-base md:text-lg font-extrabold text-text-strong shrink-0">
          <span className="text-primary">{faDigits(filteredCount)}</span>{" "}
          <span className="text-text-strong">ویزا</span>
          {hasFilters && filteredCount !== totalCount && (
            <span className="text-text-muted text-xs font-normal mr-2">
              (از {faDigits(totalCount)})
            </span>
          )}
        </h1>

        {/* ═══ جستجوی زنده + مرتب‌سازی ═══ */}
        <div className="flex items-center gap-2 w-full sm:w-auto sm:ms-auto">
          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search className="w-4 h-4 text-text-subtle absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="جستجوی کشور یا نوع ویزا..."
              aria-label="جستجوی ویزا"
              enterKeyHint="search"
              className="w-full h-10 ps-9 pe-8 rounded-md border border-border bg-white text-xs font-bold text-text-strong outline-none hover:border-primary focus:border-primary transition placeholder:font-normal placeholder:text-text-muted"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange("")}
                aria-label="پاک کردن جستجو"
                className="absolute end-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-text-muted hover:text-danger transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="relative shrink-0">
            <Select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as VisaSortKey)}
              aria-label="مرتب‌سازی"
              className="appearance-none h-10 pe-8 ps-3 rounded-md border border-border bg-white text-xs font-bold text-text-strong hover:border-primary transition cursor-pointer focus:outline-none focus:border-primary"
            >
              {VISA_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {/* ═══ تب دسته‌بندی‌های ویزا (از وردپرس) ═══ */}
      {categories.length > 0 && (
        <div
          role="tablist"
          aria-label="دسته‌بندی ویزا"
          className="mt-3 flex items-center gap-1 bg-bg-sec border border-border rounded-lg p-1 w-fit max-w-full overflow-x-auto scrollbar-hide"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!activeCategory}
            onClick={() => onCategoryChange("")}
            className={tabCls(!activeCategory)}
          >
            <span>همه</span>
            <span className={badgeCls(!activeCategory)}>{faDigits(totalCount)}</span>
          </button>

          {categories.map((c) => {
            const active = activeCategory === c.slug;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(c.slug)}
                className={tabCls(active)}
              >
                <span>{c.name}</span>
                <span className={badgeCls(active)}>{faDigits(c.count)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
