"use client";
import { useState } from "react";
import Link from "next/link";
import { Calendar, Users, BadgePercent, Home } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import type { ApiTour } from "@/types/tour";

const CUR: Record<string, string> = { IRR: "تومان", USD: "دلار", EUR: "یورو", AED: "درهم", TRY: "لیر", GBP: "پوند" };
const RATES = [
  { k: "double", label: "دبل / نفر" }, { k: "single", label: "سنگل" }, { k: "extraBed", label: "تخت اضافه" },
  { k: "childNoBed", label: "کودک بدون تخت" }, { k: "infant", label: "نوزاد" },
] as const;

export default function TourBookingPanel({ tour }: { tour: ApiTour }) {
  const dates = (tour.dates || []).filter((d) => d.status === "ACTIVE" && new Date(d.startDate) > new Date()).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const [sel, setSel] = useState(0);
  const d = dates[sel];
  const currencies = [tour.primaryCurrency || "IRR", ...(tour.secondaryCurrency ? [tour.secondaryCurrency] : [])];
  const disc = (c: string) => Number(tour.discounts?.[c]) || 0;
  const rate = (c: string, k: string): number => {
    const cp = d?.computedPrices?.[c] as Record<string, number | undefined> | undefined;
    let base = Number(cp?.[k]) || 0;
    if (!base && k === "double") base = Number(d?.adultPrice) || 0;
    if (!base && k === "single") base = Number(d?.singlePrice) || 0;
    if (!base && k === "childNoBed") base = Number(d?.childPrice) || 0;
    if (!base && k === "infant") base = Number(d?.infantPrice) || 0;
    return Math.round(base * (1 - disc(c) / 100));
  };

  return (
    <div className="rounded-lg border border-border bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-bg-sec flex items-center gap-2">
        <Calendar className="w-4 h-4 text-tour" />
        <h3 className="text-sm font-extrabold text-text-strong">تاریخ‌ها و قیمت</h3>
      </div>
      {dates.length === 0 ? (
        <div className="p-4 text-xs text-text-muted">تاریخ فعالی نیست — برای استعلام تماس بگیرید.</div>
      ) : (
        <>
          <div className="p-3 flex flex-wrap gap-2 border-b border-border/60">
            {dates.slice(0, 6).map((x, i) => (
              <button key={x.id} onClick={() => setSel(i)}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition ${i === sel ? "bg-tour text-white" : "bg-bg-sec text-text hover:bg-tour/10"}`}>
                {new Date(x.startDate).toLocaleDateString("fa-IR")}
              </button>
            ))}
          </div>
          <div className="p-4 space-y-3">
            {currencies.map((c) => (
              <div key={c}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-text-muted">{CUR[c] || c}</span>
                  {disc(c) > 0 && <span className="inline-flex items-center gap-1 text-[10px] font-bold text-danger"><BadgePercent className="w-3 h-3" />٪{faDigits(disc(c))} تخفیف</span>}
                </div>
                <div className="rounded-md border border-border divide-y divide-border/60">
                  {RATES.map((r) => (
                    <div key={r.k} className="flex items-center justify-between px-3 py-1.5 text-xs">
                      <span className="text-text-muted">{r.label}</span>
                      <span className="font-bold tabular-nums text-text-strong">{faDigits(rate(c, r.k).toLocaleString())}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {d && <div className="flex items-center gap-1 text-[11px] text-text-muted"><Users className="w-3 h-3" />ظرفیت باقی‌مانده: {faDigits(d.remainingCapacity)} نفر</div>}
          </div>
        </>
      )}
      <div className="p-4 pt-0 space-y-2">
        <Link href="/contact-us" className="block w-full text-center py-3 rounded-lg bg-tour hover:bg-tour/90 text-white text-sm font-black shadow-md transition">درخواست رزرو تور</Link>
        <Link href="/tours" className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-lg border border-border text-xs font-bold text-text-muted hover:border-tour hover:text-tour transition"><Home className="w-3.5 h-3.5" />مشاهده همه تورها</Link>
      </div>
    </div>
  );
}
