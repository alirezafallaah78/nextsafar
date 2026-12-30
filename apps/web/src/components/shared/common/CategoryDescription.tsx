"use client";

import { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";

export interface CategoryDescriptionProps {
  /** توضیح دسته‌بندی (وردپرس/بک‌اند) — HTML ساده مجاز است */
  text?: string | null;
  /** تیتر سکشن — قابل سفارشی‌سازی per-page */
  title?: string;
  className?: string;
  /** برای متن‌های بلند: دکمهٔ نمایش بیشتر/کمتر (پیش‌فرض خاموش) */
  collapsible?: boolean;
  /** تعداد خطوط در حالت جمع‌شده (وقتی collapsible فعال است) */
  clampLines?: number;
}

const stripTags = (html: string): string =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/* پاک‌سازی حداقلی: حذف تگ‌های اجرایی/جاسازی و هندلرهای inline */
const sanitizeHtml = (html: string): string =>
  html
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)\b[^>]*\/?\s*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "$1=$2#$2");

/**
 * توضیحات دسته‌بندی — سکشن ماژولار و یکپارچه برای صفحات کشور/شهر (هتل، مقصد، راهنما).
 * اگر متن خالی باشد هیچ سکشنی رندر نمی‌شود؛ استایل در همهٔ صفحات یکسان است.
 */
export default function CategoryDescription({
  text,
  title = "دربارهٔ این دسته‌بندی",
  className = "",
  collapsible = false,
  clampLines = 6,
}: CategoryDescriptionProps) {
  const raw = (text ?? "").trim();
  const plain = stripTags(raw);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!collapsible || expanded) return;
    const el = bodyRef.current;
    if (!el) return;
    setOverflowing(el.scrollHeight > el.clientHeight + 2);
  }, [collapsible, plain, clampLines, expanded]);

  if (!plain) return null;

  const clamped = collapsible && !expanded;

  return (
    <section className={`pt-8 md:pt-10 ${className}`}>
      <div className="rounded-xl border border-border bg-bg-sec/50 p-5 md:p-6">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-text-strong md:text-base">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-lightest">
            <Info className="h-4 w-4 text-primary" />
          </span>
          {title}
        </h2>
        <div
          ref={bodyRef}
          className="text-sm leading-7 text-text-muted md:text-[15px] md:leading-8
            [&_p]:mb-3 [&_p:last-child]:mb-0
            [&_a]:text-primary [&_a]:underline
            [&_strong]:font-bold [&_strong]:text-text-strong
            [&_ul]:list-disc [&_ul]:pr-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pr-5
            [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-extrabold [&_h2]:text-text-strong
            [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-text-strong"
          style={
            clamped
              ? { display: "-webkit-box", WebkitLineClamp: clampLines, WebkitBoxOrient: "vertical", overflow: "hidden" }
              : undefined
          }
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(raw) }}
        />
        {collapsible && overflowing && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="mt-3 cursor-pointer text-xs font-bold text-primary transition hover:text-primary-dark"
          >
            {expanded ? "نمایش کمتر" : "نمایش بیشتر"}
          </button>
        )}
      </div>
    </section>
  );
}
