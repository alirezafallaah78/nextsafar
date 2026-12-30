import { Check, X, Plane, Bus, BedDouble, Coffee, UtensilsCrossed, Compass, ShieldCheck, Stamp, MapPin, type LucideIcon } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import type { ApiTourService } from "@/types/tour";

const ICON_RULES: Array<[RegExp, LucideIcon]> = [
  [/پرواز|هواپیما|flight/i, Plane],
  [/ترانسفر|انتقال|transfer/i, Bus],
  [/هتل|اقامت|hotel/i, BedDouble],
  [/صبحانه|breakfast/i, Coffee],
  [/ناهار|شام|ناحار|lunch|dinner/i, UtensilsCrossed],
  [/راهنما|لیدر|guide/i, Compass],
  [/بیمه|insurance/i, ShieldCheck],
  [/ویزا|visa/i, Stamp],
  [/گشت|شهر|city/i, MapPin],
];
export function serviceIcon(name: string): LucideIcon {
  for (const [rx, ic] of ICON_RULES) if (rx.test(name)) return ic;
  return Check;
}
function dedupe(list: ApiTourService[]): ApiTourService[] {
  const seen = new Map<string, ApiTourService>();
  for (const s of list) { const k = s.name.trim(); if (!seen.has(k)) seen.set(k, s); }
  return [...seen.values()];
}

export default function TourServices({ services }: { services: ApiTourService[] }) {
  const included = dedupe(services.filter((s) => s.isIncluded));
  const excluded = dedupe(services.filter((s) => !s.isIncluded));
  if (!included.length && !excluded.length) return null;
  const fullWidth = !(included.length > 0 && excluded.length > 0);
  const itemsGrid = fullWidth ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-3 sm:grid-cols-2";

  return (
    <div>
      <h2 className="mb-5 text-lg font-extrabold text-text-strong md:text-xl">خدمات تور</h2>
      <div className={fullWidth ? "grid gap-4" : "grid gap-4 md:grid-cols-2"}>
        {included.length > 0 && (
          <div className="rounded-2xl border border-border/60 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-lightest text-primary"><Check className="h-4 w-4" /></span>
              <h3 className="text-[15px] font-extrabold text-text-strong">شامل تور</h3>
              <span className="ms-auto rounded-full bg-bg-sec px-2.5 py-0.5 text-[12px] font-bold text-text-muted">{faDigits(included.length)}</span>
            </div>
            <ul className={itemsGrid}>
              {included.map((s) => { const Icon = serviceIcon(s.name); return (
                <li key={s.name} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-lightest/60 text-primary"><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold text-text-strong">{s.name}</span>
                    {s.description && <span className="block text-[12px] leading-5 text-text-muted">{s.description}</span>}
                  </span>
                </li>
              ); })}
            </ul>
          </div>
        )}
        {excluded.length > 0 && (
          <div className="rounded-2xl border border-border/60 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-bg-sec text-text-subtle"><X className="h-4 w-4" /></span>
              <h3 className="text-[15px] font-extrabold text-text-strong">شامل تور نیست</h3>
              <span className="ms-auto rounded-full bg-bg-sec px-2.5 py-0.5 text-[12px] font-bold text-text-muted">{faDigits(excluded.length)}</span>
            </div>
            <ul className={itemsGrid}>
              {excluded.map((s) => (
                <li key={s.name} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-bg-sec text-text-subtle"><X className="h-4 w-4" /></span>
                  <span className="min-w-0 text-[13px] font-bold text-text-muted">{s.name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
