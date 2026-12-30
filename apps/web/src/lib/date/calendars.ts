import { gregorianToJalali, jalaliToGregorian } from "./convert";
import type { CalendarSystem, ISODate, YMD } from "./types";

const p2 = (n: number) => String(n).padStart(2, "0");
const p4 = (n: number) => String(n).padStart(4, "0");
const parseISO = (iso: ISODate): YMD | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
};
const isoStr = (g: YMD) => `${p4(g.y)}-${p2(g.m)}-${p2(g.d)}`;
const fmt = (p: YMD) => `${p4(p.y)}/${p2(p.m)}/${p2(p.d)}`;

export const gregorianCalendar: CalendarSystem = {
  id: "gregorian", label: "تاریخ میلادی", short: "میلادی", dir: "ltr",
  months: ["ژانویه", "فوریه", "مارس", "آوریل", "مه", "ژوئن", "ژوئیه", "اوت", "سپتامبر", "اکتبر", "نوامبر", "دسامبر"],
  fromISO: parseISO,
  toISO: (p) => {
    if (!p.y || !p.m || !p.d || p.m < 1 || p.m > 12) return null;
    if (p.d < 1 || p.d > new Date(p.y, p.m, 0).getDate()) return null;
    return isoStr(p);
  },
  daysInMonth: (y, m) => new Date(y, m, 0).getDate(),
  format: fmt,
  formatISO: (iso) => { const p = parseISO(iso); return p ? fmt(p) : ""; },
};

export const jalaliCalendar: CalendarSystem = {
  id: "jalali", label: "تاریخ شمسی", short: "شمسی", dir: "rtl",
  months: ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"],
  fromISO: (iso) => { const g = parseISO(iso); return g ? gregorianToJalali(g.y, g.m, g.d) : null; },
  toISO: (p) => {
    if (!p.y || !p.m || !p.d || p.m < 1 || p.m > 12) return null;
    if (p.d < 1 || p.d > jalaliCalendar.daysInMonth(p.y, p.m)) return null;
    return isoStr(jalaliToGregorian(p.y, p.m, p.d));
  },
  daysInMonth: (y, m) => {
    if (m <= 6) return 31;
    if (m <= 11) return 30;
    const g = jalaliToGregorian(y, 12, 30);
    const b = gregorianToJalali(g.y, g.m, g.d);
    return b.y === y && b.m === 12 && b.d === 30 ? 30 : 29;
  },
  format: fmt,
  formatISO: (iso) => { const p = jalaliCalendar.fromISO(iso); return p ? fmt(p) : ""; },
};

/* ── رجیستری: افزودن تقویم جدید بدون تغییر کامپوننت‌ها ── */
const registry = new Map<string, CalendarSystem>();
export function registerCalendar(c: CalendarSystem) { registry.set(c.id, c); return c; }
export function getCalendar(id?: string): CalendarSystem { return (id && registry.get(id)) || jalaliCalendar; }
export function listCalendars(ids?: string[]): CalendarSystem[] {
  const all = [...registry.values()];
  return ids && ids.length ? ids.map((i) => registry.get(i)).filter(Boolean) as CalendarSystem[] : all;
}
registerCalendar(jalaliCalendar);
registerCalendar(gregorianCalendar);
