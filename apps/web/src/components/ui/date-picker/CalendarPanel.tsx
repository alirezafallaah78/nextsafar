"use client";
import Select from "@/components/ui/Select";
import { ChevronDown, RotateCcw, CalendarCheck } from "lucide-react";
import type { DatePickerState } from "./use-date-picker";

const faNum = (n: number) => new Intl.NumberFormat("fa-IR", { useGrouping: false }).format(n);

function PartSelect({ label, value, options, disabled, onChange, render }: {
  label: string; value: number; options: number[]; disabled?: boolean;
  onChange: (n: number) => void; render?: (n: number) => string;
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-center text-[11px] font-bold text-text-muted">{label}</label>
      <div className="relative">
        <Select
          value={value || ""} disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="ns-input !h-10 w-full appearance-none px-2 pe-6 text-center text-[13px] font-bold disabled:opacity-40"
        >
          <option value="">—</option>
          {options.map((n) => <option key={n} value={n}>{render ? render(n) : faNum(n)}</option>)}
        </Select>
        
      </div>
    </div>
  );
}

/** پنل تقویم — مستقل از پاپ‌اور؛ inline هم قابل استفاده است */
export default function CalendarPanel({ state, hint, onDone, className = "" }: {
  state: DatePickerState; hint?: string; onDone?: () => void; className?: string;
}) {
  const { cal, systems, setCalendar, parts, years, months, days, setPart } = state;
  const commitDay = (d: number) => { setPart("d", d); onDone?.(); };

  return (
    <div className={`rounded-lg border border-border bg-white p-3 shadow-xl ${className}`}>
      {systems.length > 1 && (
        <div className="mb-3 flex gap-1 rounded-lg bg-bg-sec p-1">
          {systems.map((s) => (
            <button key={s.id} type="button" onClick={() => setCalendar(s.id)}
              className={`flex-1 rounded-md px-2 py-1.5 text-[12px] font-bold transition ${cal.id === s.id ? "bg-visa text-white shadow-sm" : "text-text-muted hover:text-text-strong"}`}>
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* روز (راست) — ماه (وسط) — سال (چپ) */}
      <div dir="rtl" className="grid grid-cols-3 gap-2">
        <PartSelect label="روز" value={parts.d} options={days} disabled={!parts.m} onChange={commitDay} />
        <PartSelect label="ماه" value={parts.m} options={months} disabled={!parts.y}
          onChange={(n) => setPart("m", n)} render={(n) => `${faNum(n)} - ${cal.months[n - 1]}`} />
        <PartSelect label="سال" value={parts.y} options={years} onChange={(n) => setPart("y", n)} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2">
        <button type="button" onClick={() => { state.selectToday(); onDone?.(); }} disabled={!state.todayAllowed}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-visa hover:bg-visa/10 disabled:opacity-30">
          <CalendarCheck className="h-3.5 w-3.5" /> امروز
        </button>
        <button type="button" onClick={() => { state.clear(); onDone?.(); }} disabled={!state.hasValue}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-text-muted hover:bg-bg-sec disabled:opacity-30">
          <RotateCcw className="h-3.5 w-3.5" /> پاک کردن
        </button>
      </div>

      {hint && <p className="mt-2 text-[11px] leading-5 text-text-subtle">{hint}</p>}
    </div>
  );
}
