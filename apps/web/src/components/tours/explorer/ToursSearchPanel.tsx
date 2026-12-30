"use client";

import type { ReactNode, RefObject } from "react";
import { Search, X } from "lucide-react";

interface Props {
  value: string;
  onChange: (v: string) => void;
  searchRef: RefObject<HTMLDivElement | null>;
  savedAction?: ReactNode;
}

/**
 * باکس یکپارچه «جستجو + ذخیره‌شده‌ها»
 * دسکتاپ: جستجو و دکمه ذخیره‌شده‌ها کنار هم داخل یک سکشن باکس‌شده
 * موبایل: فقط جستجو (بالای نتایج)؛ دکمه ذخیره‌شده‌ها کنار شمارنده تور می‌رود
 */
export default function ToursSearchPanel({ value, onChange, searchRef, savedAction }: Props) {
  return (
    <section
      aria-label="جستجوی تور"
      className="mb-4 rounded-lg border border-border bg-gradient-to-b from-bg-sec/80 to-white p-3 sm:p-4 lg:mb-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div ref={searchRef} className="min-w-0 flex-1">
          <label
            htmlFor="tours-search"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-text-strong"
          >
            <Search className="h-3.5 w-3.5 text-primary" />
            جستجوی تور
          </label>
          <div className="relative">
            <input
              id="tours-search"
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="نام تور، مقصد یا دسته‌بندی..."
              autoComplete="off"
              className="h-11 w-full rounded-md border border-border bg-white ps-4 pe-10 text-[13px] font-medium text-text-strong outline-none transition-all placeholder:text-text-subtle focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            {value ? (
              <button
                type="button"
                onClick={() => onChange("")}
                aria-label="پاک کردن جستجو"
                className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-text-muted transition hover:bg-bg-sec hover:text-text-strong"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            )}
          </div>
        </div>
        {savedAction && <div className="hidden shrink-0 lg:block">{savedAction}</div>}
      </div>
    </section>
  );
}
