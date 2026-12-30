/**
 * SingleDatePicker - انتخاب یک تاریخ (مخصوص برنامه سفر AI)
 * پاپ‌آپ تک‌ماهه که دقیقاً بالای فیلد تاریخ و هم‌عرض آن باز می‌شود (متصل به فیلد).
 * React Portal برای جلوگیری از کلیپ شدن در مودال/دراور.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar as CalendarIcon } from "lucide-react";
import CalendarPanel, { CalRange } from "@/components/search/CalendarPanel";
import { parseJalaliDate, formatJalaliDate } from "@/lib/utils/jalali";

const GAP = 6;          /* فاصله پنل تا فیلد — با caret متصل به نظر می‌رسد */
const MARGIN = 8;       /* حاشیه امن viewport */
const EST_HEIGHT = 420; /* ارتفاع تقریبی تقویم تک‌ماهه تا قبل از اندازه‌گیری واقعی */

export function SingleDatePicker({
  value,
  onChange,
  label = "تاریخ",
  placeholder = "انتخاب کنید",
  disabled = false,
}: {
  value?: string;
  onChange: (v: string | undefined) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  /* ═══ موقعیت: همیشه بالای سکشن تاریخ، هم‌عرض فیلد و چسبیده به آن ═══ */
  const update = useCallback(() => {
    const container = ref.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const vw = window.innerWidth;

    const width = Math.min(Math.max(cRect.width, 320), vw - MARGIN * 2);
    const measured = panelRef.current?.offsetHeight ?? 0;
    const height = measured > 60 ? measured : EST_HEIGHT;

    let top = cRect.top - height - GAP;          /* بالای فیلد تاریخ */
    if (top < MARGIN) top = cRect.bottom + GAP;  /* فال‌بک نادر: پایین فیلد */
    const left = Math.max(MARGIN, Math.min(cRect.left, vw - MARGIN - width));

    setPos((p) =>
      p && p.top === top && p.left === left && p.width === width
        ? p
        : { top, left, width },
    );
  }, []);

  useEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const raf = requestAnimationFrame(update);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, session, update]);

  /* ═══ بعد از رندر پنل: اصلاح موقعیت با ارتفاع واقعی + دنبال‌کردن تغییر اندازه (۵↔۶ ردیف ماه) ═══ */
  useEffect(() => {
    if (!open || !pos) return;
    const el = panelRef.current;
    if (!el) return;
    update();
    const ro = new ResizeObserver(() => update());
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, pos, update]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      const target = e.target as Node;
      if (ref.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const openPopup = useCallback(() => {
    setSession((s) => s + 1);
    setOpen(true);
  }, []);

  const liveUpdate = useCallback(
    (r: CalRange) => {
      onChange(r.from ? formatJalaliDate(r.from) : undefined);
    },
    [onChange],
  );

  const confirm = useCallback(() => setOpen(false), []);

  return (
    <div ref={ref} className="relative w-full">
      <span className="text-xs font-semibold text-text-muted block mb-1.5">
        {label}
      </span>
      <button
        type="button"
        disabled={mounted ? disabled || undefined : undefined}
        onClick={openPopup}
        className={`ns-input w-full flex items-center justify-between gap-2 cursor-pointer text-start ${
          disabled ? "bg-bg-sec cursor-not-allowed" : ""
        }`}
      >
        <span
          className={value ? "text-text truncate" : "text-text-subtle truncate"}
        >
          {value || placeholder}
        </span>
        <CalendarIcon className="w-4 h-4 text-primary-500 shrink-0" />
      </button>

      {open &&
        pos &&
        mounted &&
        createPortal(
          <div
            ref={panelRef}
            style={{
              position: "fixed",
              top: pos.top,
              left: pos.left,
              width: pos.width,
              maxWidth: "calc(100vw - 16px)",
              zIndex: 9999,
            }}
            className="bg-white rounded-lg border border-border shadow-card-hover p-4"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <CalendarPanel
              key={session}
              mode="single"
              monthsCount={1}
              initial={{
                from: parseJalaliDate(value) ?? null,
                to: null,
              }}
              fromName={label}
              toName=""
              onLiveChange={liveUpdate}
              onConfirm={confirm}
            />
            {/* اتصال بصری پنل به فیلد تاریخ */}
            <span
              aria-hidden="true"
              className="absolute -bottom-[6px] left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-white border-b border-r border-border"
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
