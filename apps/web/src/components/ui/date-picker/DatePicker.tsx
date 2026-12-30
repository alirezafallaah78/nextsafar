"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Calendar, X } from "lucide-react";
import CalendarPanel from "./CalendarPanel";
import { useDatePicker, type UseDatePickerOptions } from "./use-date-picker";
import type { ISODate } from "@/lib/date";

export interface DatePickerProps extends UseDatePickerOptions {
  value: ISODate | null;
  onChange: (iso: ISODate | null) => void;
  placeholder?: string;
  error?: boolean;
  hint?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  allowClear?: boolean;
  name?: string;
  id?: string;
  className?: string;
  /** تریگر سفارشی — برای استفاده در جدول/کارت و… */
  renderTrigger?: (p: { display: string; open: boolean; toggle: () => void }) => React.ReactNode;
}

export default function DatePicker({
  placeholder = "انتخاب تاریخ", error, hint, disabled, size = "md", allowClear = true,
  name, id, className = "", renderTrigger, ...opts
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const state = useDatePicker(opts);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const autoId = useId();
  const fieldId = id ?? autoId;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const toggle = () => { if (!disabled) setOpen((v) => !v); };
  const h = size === "sm" ? "!h-10" : "!h-11";

  return (
    <div className={`relative ${className}`} ref={boxRef}>
      {name && <input type="hidden" name={name} value={opts.value ?? ""} />}
      {renderTrigger ? renderTrigger({ display: state.display, open, toggle }) : (
        <button
          id={fieldId} type="button" onClick={toggle} disabled={disabled} aria-expanded={open} aria-haspopup="dialog"
          className={`ns-input ${h} flex w-full items-center justify-between gap-2 text-[13px] font-bold disabled:opacity-50 ${error ? "!border-danger" : ""}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-visa" />
            <span className={state.display ? "truncate text-text-strong" : "text-text-subtle"} dir="ltr">
              {state.display || placeholder}
            </span>
          </span>
          {allowClear && state.hasValue ? (
            <span
              role="button" tabIndex={-1} aria-label="پاک کردن تاریخ"
              onClick={(e) => { e.stopPropagation(); state.clear(); }}
              className="shrink-0 rounded-full p-0.5 text-text-subtle hover:bg-bg-sec hover:text-danger"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-visa/10 px-1.5 py-0.5 text-[10px] font-bold text-visa">{state.cal.short}</span>
          )}
        </button>
      )}

      {open && (
        <div role="dialog" aria-label="انتخاب تاریخ"
          className="absolute z-50 mt-1 w-full min-w-[286px] max-h-[60vh] overflow-y-auto rounded-lg
                     [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-bg-sec
                     [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-visa/40 hover:[&::-webkit-scrollbar-thumb]:bg-visa/70">
          <CalendarPanel state={state} hint={hint} onDone={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
