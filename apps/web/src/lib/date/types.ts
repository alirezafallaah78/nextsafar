export type ISODate = string; /* YYYY-MM-DD (میلادی، مبنای ذخیره/مقایسه) */
export interface YMD { y: number; m: number; d: number }

/** قرارداد هر سیستم تقویمی — افزودن تقویم جدید فقط پیاده‌سازی همین است */
export interface CalendarSystem {
  id: string;
  label: string;
  short: string;
  dir: "rtl" | "ltr";
  months: readonly string[];
  fromISO(iso: ISODate): YMD | null;
  toISO(p: YMD): ISODate | null;
  daysInMonth(y: number, m: number): number;
  format(p: YMD): string;
  formatISO(iso: ISODate): string;
}
