"use client";
import Image from "next/image";
import { Ship, Train, Plane, Hotel, Bus, MapPin, Clock } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import type { ApiTour, ApiRatePrice } from "@/types/tour";
import { applyDiscount } from "@/lib/pricing/tour-rates";
import { useTourMoney } from "@/components/tours/use-tour-money";

const CUR: Record<string, string> = { IRR: "تومان", USD: "دلار", EUR: "یورو", AED: "درهم", TRY: "لیر", GBP: "پوند" };
const RATES = [
  { f: "doublePrice", label: "دبل / نفر" }, { f: "singlePrice", label: "سنگل" },
  { f: "extraBedPrice", label: "تخت اضافه" }, { f: "childNoBedPrice", label: "کودک بدون تخت" }, { f: "infantPrice", label: "نوزاد" },
] as const;
const SEG_ICON: Record<string, typeof Plane> = { FLIGHT: Plane, HOTEL: Hotel, TRANSFER: Bus, TRAIN: Train, CRUISE: Ship };
const SEG_LABEL: Record<string, string> = { FLIGHT: "پرواز", HOTEL: "هتل", TRANSFER: "ترانسفر", TRAIN: "قطار", CRUISE: "کروز" };

function RateTable({ prices, currencies, discounts }: { prices?: ApiRatePrice[]; currencies: string[]; discounts?: Record<string, number> }) {
  if (!prices || !prices.length) return null;
  const disc = (c: string) => Number(discounts?.[c]) || 0;
  const tm = useTourMoney();
  const get = (c: string, f: string) => { const p = prices.find((x) => x.currency === c); const v = p ? (p as unknown as Record<string, number>)[f] || 0 : 0; return applyDiscount(v, disc(c)); };
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-right text-xs">
        <thead><tr className="bg-bg-sec text-text-muted">
          <th className="px-3 py-2 font-bold">نوع نرخ</th>
          {currencies.map((c) => <th key={c} className="px-3 py-2 font-bold">{c === "IRR" ? tm(0, c).label : (CUR[c] || c)}</th>)}
        </tr></thead>
        <tbody>{RATES.map((r) => (
          <tr key={r.f} className="border-t border-border/60">
            <td className="px-3 py-2 font-bold text-text-strong">{r.label}</td>
            {currencies.map((c) => <td key={c} className="px-3 py-2 tabular-nums text-text">{faDigits((c === "IRR" ? tm(get(c, r.f), c).amount : get(c, r.f)).toLocaleString())}</td>)}
          </tr>))}
        </tbody>
      </table>
    </div>
  );
}

export default function TourKindSections({ tour }: { tour: ApiTour }) {
  const kind = tour.tourKind || "SINGLE";
  const currencies = [tour.primaryCurrency || "IRR", ...(tour.secondaryCurrency ? [tour.secondaryCurrency] : [])];

  if (kind === "CRUISE" || kind === "TRAIN") {
    const Icon = kind === "CRUISE" ? Ship : Train;
    return (
      <section className="space-y-6">
        <h2 className="text-lg md:text-xl font-extrabold text-text-strong">{kind === "CRUISE" ? "کشتی کروز" : "قطار"}</h2>
        {tour.vehicle && (
          <div className="flex items-center gap-4 rounded-lg border border-border p-4">
            <div className="relative w-24 h-16 rounded-md overflow-hidden bg-bg-sec shrink-0">
              {tour.vehicle.featuredImage ? <Image src={tour.vehicle.featuredImage} alt={tour.vehicle.name} fill sizes="96px" className="object-cover" /> : <Icon className="w-8 h-8 text-tour/40 m-auto absolute inset-0" />}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-text-strong flex items-center gap-2"><Icon className="w-4 h-4 text-tour" />{tour.vehicle.name}</div>
              {tour.vehicle.operator && <div className="text-xs text-text-muted mt-0.5">{tour.vehicle.operator}</div>}
              {tour.vehicleNights ? <div className="text-[12px] text-text-muted mt-0.5 inline-flex items-center gap-1"><Clock className="w-3 h-3" />{faDigits(tour.vehicleNights)} شب روی {kind === "CRUISE" ? "کشتی" : "قطار"}</div> : null}
            </div>
          </div>
        )}
        {(tour.cabinCategories || []).length > 0 && (
          <div className="space-y-4">
            <h3 className="text-sm font-extrabold text-text-strong">{kind === "CRUISE" ? "انواع کابین" : "انواع کوپه"}</h3>
            {(tour.cabinCategories || []).map((c) => (
              <div key={c.id} className="space-y-2">
                <div className="text-xs font-bold text-text-strong">{c.name}{c.code ? ` (${c.code})` : ""}</div>
                <RateTable prices={c.prices} currencies={currencies} discounts={tour.discounts} />
              </div>
            ))}
          </div>
        )}
        {(tour.cruiseSegments || []).length > 0 && (
          <div className="space-y-4">
            <h3 className="text-sm font-extrabold text-text-strong">بخش‌های سفر</h3>
            {(tour.cruiseSegments || []).map((s) => { const I = SEG_ICON[s.kind] || Plane; return (
              <div key={s.id} className="rounded-lg border border-border p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-text-strong">
                  <I className="w-4 h-4 text-tour" />{SEG_LABEL[s.kind] || s.kind}
                  {s.label && <span className="text-text-muted font-normal">— {s.label}</span>}
                  {s.kind === "HOTEL" && s.nights > 0 && <span className="text-text-muted font-normal inline-flex items-center gap-1"><Clock className="w-3 h-3" />{faDigits(s.nights)} شب</span>}
                </div>
                {(s.originText || s.destinationText) && <div className="text-[12px] text-text-muted inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{s.originText} → {s.destinationText}</div>}
                <RateTable prices={s.prices} currencies={currencies} discounts={tour.discounts} />
              </div>); })}
          </div>
        )}
      </section>
    );
  }

  if (kind === "COMBINED") {
    return (
      <section className="space-y-6">
        <h2 className="text-lg md:text-xl font-extrabold text-text-strong">مکان‌ها و ترکیب هتل‌ها</h2>
        {(tour.places || []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(tour.places || []).map((p) => (
              <span key={p.id} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-bg-sec text-xs font-bold text-text">
                <MapPin className="w-3 h-3 text-tour" />{p.destination?.name || p.label || `مکان ${faDigits(p.index)}`}
                <span className="text-text-muted font-normal">· {faDigits(p.nights)} شب</span>
              </span>
            ))}
          </div>
        )}
        {(tour.hotelPackages || []).map((pk, i) => (
          <div key={pk.id} className="space-y-2">
            <div className="text-xs font-bold text-text-strong">{pk.label || `ردیف ${faDigits(i + 1)}`}</div>
            <RateTable prices={pk.prices} currencies={currencies} discounts={tour.discounts} />
          </div>
        ))}
      </section>
    );
  }
  return null;
}
