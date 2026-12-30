// src/hooks/use-hero-prefetch.ts
"use client";

import { useEffect } from "react";

interface Options {
  /** این‌ها رد می‌شوند (مثلاً تصویر تبِ فعال که همین الان لود شده) */
  skip?: string[];
  /** فاصله بین هر prefetch تا شبکه اشغال نشود */
  delay?: number;
}

/**
 * پیش‌بارگیریِ نامحسوسِ هیروها:
 *  - فقط دسکتاپ (موبایل اصلاً هیرو ندارد)
 *  - فقط بعد از load شدن کامل صفحه + در زمان بیکاری مرورگر (requestIdleCallback)
 *  - با اولویت پایین و پلکانی، و احترام به Save-Data و شبکه‌های 2g
 * نتیجه: تعویض تب، تصویر را از کش می‌خواند → آنی.
 */
export function useHeroPrefetch(urls: string[], { skip = [], delay = 150 }: Options = {}) {
  const key = urls.join("|");
  const skipKey = skip.join("|");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(min-width: 768px)").matches) return;

    const conn = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    if (conn?.saveData) return;
    if (conn?.effectiveType && /(^|-)2g$/.test(conn.effectiveType)) return;

    const skipSet = new Set(skipKey ? skipKey.split("|") : []);
    const queue = Array.from(new Set(key ? key.split("|") : [])).filter(
      (u) => u && !skipSet.has(u),
    );
    if (queue.length === 0) return;

    let cancelled = false;
    const timers: number[] = [];
    let idleId: number | null = null;

    const start = () => {
      queue.forEach((url, i) => {
        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            const img = new window.Image();
            img.setAttribute("fetchpriority", "low");
            img.decoding = "async";
            img.src = url;
          }, i * delay),
        );
      });
    };

    const schedule = () => {
      const ric = (window as Window & {
        requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      }).requestIdleCallback;
      if (ric) idleId = ric(start, { timeout: 2500 });
      else timers.push(window.setTimeout(start, 800));
    };

    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      cancelled = true;
      timers.forEach((t) => clearTimeout(t));
      const cic = (window as Window & { cancelIdleCallback?: (h: number) => void })
        .cancelIdleCallback;
      if (idleId !== null && cic) cic(idleId);
      window.removeEventListener("load", schedule);
    };
  }, [key, skipKey, delay]);
}
