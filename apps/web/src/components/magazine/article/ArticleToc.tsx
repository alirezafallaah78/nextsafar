"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { ChevronDown, List } from "lucide-react";
import type { ArticleHeading } from "@/lib/article";

interface Props {
  headings: ArticleHeading[];
}

/* ارتفاع هدر چسبان سایت از توکن سراسری خوانده می‌شود (موبایل 84 / دسکتاپ 140) */
function headerOffset(): number {
  if (typeof window === "undefined") return 96;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--ns-header-offset");
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : 96;
}

/**
 * فهرست مطالب مقاله — دسکتاپ: سایدبار چسبان با هایلایت تیتر فعال (Scroll Spy)
 * موبایل: باکس بازشونده بالای مقاله
 */
export default function ArticleToc({ headings }: Props) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");

  /* ═══ Scroll Spy — تیتر فعلی را دنبال می‌کند ═══ */
  useEffect(() => {
    if (!headings.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const offset = headerOffset() + 32;
      let current = headings[0].id;
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= offset) current = h.id;
        else break;
      }
      /* انتهای صفحه: آخرین تیتر فعال بماند */
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = headings[headings.length - 1].id;
      }
      setActiveId(current);
    };
    const schedule = () => { if (!raf) raf = window.requestAnimationFrame(update); };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [headings]);

  if (!headings.length) return null;

  const jump = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset() - 20;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    setActiveId(id);
    setOpen(false);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav aria-label="فهرست مطالب" className="rounded-xl border border-border bg-bg-sec/60 p-3 md:p-4">
      {/* موبایل: عنوان بازشونده */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-2 text-sm font-extrabold text-text-strong lg:hidden"
      >
        <span className="flex items-center gap-2">
          <List className="h-4 w-4 text-primary" />
          فهرست مطالب
        </span>
        <ChevronDown className={`h-4 w-4 text-text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {/* دسکتاپ: عنوان ثابت */}
      <p className="hidden items-center gap-2 text-sm font-extrabold text-text-strong lg:flex">
        <List className="h-4 w-4 text-primary" />
        فهرست مطالب
      </p>

      <ol className={`${open ? "block" : "hidden"} mt-3 space-y-0.5 lg:block`}>
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              onClick={(e) => jump(e, h.id)}
              aria-current={activeId === h.id ? "location" : undefined}
              className={`block border-s-2 py-1.5 pe-2 text-xs leading-6 transition-colors ${
                h.level === 3 ? "ps-6" : "ps-3"
              } ${
                activeId === h.id
                  ? "border-primary font-bold text-primary-dark"
                  : "border-divider text-text-muted hover:border-primary-light hover:text-primary"
              }`}
            >
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}