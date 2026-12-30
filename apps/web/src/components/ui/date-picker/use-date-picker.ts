"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getCalendar, listCalendars, todayISO, isInRange, type CalendarSystem, type ISODate, type YMD } from "@/lib/date";

export interface UseDatePickerOptions {
  value?: ISODate | null;
  onChange?: (iso: ISODate | null) => void;
  min?: ISODate;
  max?: ISODate;
  /** شناسه تقویم‌های مجاز — پیش‌فرض: همه */
  calendars?: string[];
  defaultCalendar?: string;
}

export interface DatePickerState {
  cal: CalendarSystem;
  systems: CalendarSystem[];
  setCalendar: (id: string) => void;
  parts: YMD;
  years: number[];
  months: number[];
  days: number[];
  setPart: (k: "y" | "m" | "d", n: number) => void;
  display: string;
  hasValue: boolean;
  clear: () => void;
  selectToday: () => void;
  todayAllowed: boolean;
  min?: ISODate;
  max?: ISODate;
}

/** منطق کامل انتخاب تاریخ — بدون هیچ UI؛ قابل استفاده در هر کامپوننت سفارشی */
export function useDatePicker(o: UseDatePickerOptions): DatePickerState {
  const key = (o.calendars ?? []).join(",");
  const systems = useMemo(() => listCalendars(o.calendars), [key]);
  const [calId, setCalId] = useState(() =>
    o.defaultCalendar && systems.some((s) => s.id === o.defaultCalendar) ? o.defaultCalendar : systems[0]?.id ?? "jalali",
  );
  const cal = getCalendar(calId);
  const [parts, setParts] = useState<YMD>({ y: 0, m: 0, d: 0 });

  useEffect(() => {
    const p = o.value ? cal.fromISO(o.value) : null;
    setParts(p ?? { y: 0, m: 0, d: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o.value, calId]);

  const ok = useCallback((iso: ISODate | null) => isInRange(iso, o.min, o.max), [o.min, o.max]);

  const years = useMemo(() => {
    const cur = cal.fromISO(todayISO())!.y;
    const lo = Number((o.min && cal.fromISO(o.min)?.y) || cur - 100);
    const hi = Number((o.max && cal.fromISO(o.max)?.y) || cur + 20);
    const out: number[] = [];
    for (let y = lo; y <= hi; y++) {
      const first = cal.toISO({ y, m: 1, d: 1 });
      const last = cal.toISO({ y, m: 12, d: cal.daysInMonth(y, 12) });
      if ((!o.max || (first && first <= o.max)) && (!o.min || (last && last >= o.min))) out.push(y);
    }
    return o.max && o.max <= todayISO() ? out.reverse() : out;
  }, [calId, o.min, o.max]);

  const months = useMemo(() => {
    if (!parts.y) return [];
    const out: number[] = [];
    for (let m = 1; m <= 12; m++) {
      const first = cal.toISO({ y: parts.y, m, d: 1 });
      const last = cal.toISO({ y: parts.y, m, d: cal.daysInMonth(parts.y, m) });
      if ((!o.max || (first && first <= o.max)) && (!o.min || (last && last >= o.min))) out.push(m);
    }
    return out;
  }, [calId, parts.y, o.min, o.max]);

  const days = useMemo(() => {
    if (!parts.y || !parts.m) return [];
    const out: number[] = [];
    for (let d = 1; d <= cal.daysInMonth(parts.y, parts.m); d++) {
      if (ok(cal.toISO({ y: parts.y, m: parts.m, d }))) out.push(d);
    }
    return out;
  }, [calId, parts.y, parts.m, ok]);

  const setPart = (k: "y" | "m" | "d", n: number) => {
    const next: YMD = { ...parts, [k]: n };
    if (k !== "d" && next.y && next.m && next.d) {
      const dim = cal.daysInMonth(next.y, next.m);
      if (next.d > dim) next.d = dim;
    }
    setParts(next);
    const iso = cal.toISO(next);
    if (iso && ok(iso)) o.onChange?.(iso);
  };

  const today = todayISO();
  return {
    cal, systems, setCalendar: setCalId, parts, years, months, days, setPart,
    display: o.value ? cal.formatISO(o.value) : "",
    hasValue: !!o.value,
    clear: () => { setParts({ y: 0, m: 0, d: 0 }); o.onChange?.(null); },
    selectToday: () => { if (ok(today)) o.onChange?.(today); },
    todayAllowed: ok(today),
    min: o.min, max: o.max,
  };
}
