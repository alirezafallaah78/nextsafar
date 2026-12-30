export * from "./types";
export * from "./convert";
export * from "./calendars";
import { getCalendar } from "./calendars";
import type { ISODate } from "./types";

const p2 = (n: number) => String(n).padStart(2, "0");
const p4 = (n: number) => String(n).padStart(4, "0");
const ofDate = (t: Date) => `${p4(t.getFullYear())}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
const asDate = (iso: ISODate) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };

export const todayISO = (): ISODate => ofDate(new Date());
export const addDaysISO = (iso: ISODate, days: number): ISODate => { const t = asDate(iso); t.setDate(t.getDate() + days); return ofDate(t); };
export const addYearsISO = (iso: ISODate, years: number): ISODate => { const t = asDate(iso); t.setFullYear(t.getFullYear() + years); return ofDate(t); };
export const diffDaysISO = (a: ISODate, b: ISODate): number => Math.round((asDate(a).getTime() - asDate(b).getTime()) / 86400000);
export const clampISO = (iso: ISODate, min?: ISODate, max?: ISODate): ISODate => (min && iso < min ? min : max && iso > max ? max : iso);
export const isInRange = (iso: ISODate | null | undefined, min?: ISODate, max?: ISODate): boolean =>
  !!iso && (!min || iso >= min) && (!max || iso <= max);
export const formatIn = (iso: ISODate | null | undefined, calId?: string): string => (iso ? getCalendar(calId).formatISO(iso) : "");
