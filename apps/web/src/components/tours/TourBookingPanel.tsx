"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Users, BadgePercent, Home } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";
import { finalRate, originalRate, RATE_KEYS } from "@/lib/pricing/tour-rates";
import { useTourMoney } from "@/components/tours/use-tour-money";
import type { ApiTour } from "@/types/tour";

const CUR: Record<string, string> = { IRR: "تومان", USD: "دلار", EUR: "یورو", AED: "درهم", TRY: "لیر", GBP: "پوند" };
const LABEL: Record<string, string> = { double: "دبل / نفر", single: "سنگل", extraBed: "تخت اضافه", childNoBed: "کودک بدون تخت", infant: "نوزاد" };

/** now از سرور می‌آید تا رندر خالص بماند (بدون hydration mismatch) */
export default function TourBookingPanel({ tour, now: initialNow }: { tour: ApiTour; now: number }) {
  const [sel, setSel] = useState(0);
  const [now, setNow] = useState(initialNow);
  useEffect(() => { const t = setTimeout(() => setNow(Date.now()), 0); return () => clearTimeout(t); }, []);

  const dates = useMemo(
    () => (tour.dates || [])
      .filter((d) => d.status === "ACTIVE" && new Date(d.startDate).getTime() > now)
      .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [tour.dates, now],
  );
  const d = dates[Math.min(sel, Math.max(0, dates.length - 1))];
  const currencies = [tour.primaryCurrency || "IRR", ...(tour.secondaryCurrency ? [tour.secondaryCurrency] : [])];
  const disc = (c: string) => Number(tour.discounts?.[c]) || 0;
  const tm = useTourMoney();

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
                className={`px-3 py-1.5 rounded-md text-[12px] font-bold transition ${i === sel ? "bg-tour text-white" : "bg-bg-sec text-text hover:bg-tour/10"}`}>
                {faDigits(formatJalaliDate(new Date(x.startDate)))}
              </button>
            ))}
          </div>
          <div className="p-4 space-y-3">
            {currencies.map((c) => (
              <div key={c}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[12px] font-bold text-text-muted">{c === "IRR" ? tm(0, c).label : (CUR[c] || c)}</span>
                  {disc(c) > 0 && <span className="inline-flex items-center gap-1 text-[12px] font-bold text-danger"><BadgePercent className="w-3 h-3" />٪{faDigits(disc(c))} تخفیف</span>}
                </div>
                <div className="rounded-md border border-border divide-y divide-border/60">
                  {RATE_KEYS.map((k) => (
                    <div key={k} className="flex items-center justify-between px-3 py-1.5 text-xs">
                      <span className="text-text-muted">{LABEL[k]}</span>
                      <span className="flex items-baseline gap-1.5 tabular-nums"><span className="font-bold text-text-strong">{faDigits((c === "IRR" ? tm(finalRate(d, c, k, disc(c)), c).amount : finalRate(d, c, k, disc(c))).toLocaleString("en-US"))}</span>{originalRate(d, c, k, disc(c)) > finalRate(d, c, k, disc(c)) && (<span className="text-[11px] font-bold text-text-subtle line-through">{faDigits((c === "IRR" ? tm(originalRate(d, c, k, disc(c)), c).amount : originalRate(d, c, k, disc(c))).toLocaleString("en-US"))}</span>)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {d && <div className="flex items-center gap-1 text-[12px] text-text-muted"><Users className="w-3 h-3" />ظرفیت باقی‌مانده: {faDigits(d.remainingCapacity)} نفر</div>}
          </div>
        </>
      )}
      <div className="p-4 pt-0 space-y-2">
        <Link href={`/contact-us?tour=${encodeURIComponent(tour.slug)}`} className="block w-full text-center py-3 rounded-lg bg-tour hover:bg-tour/90 text-white text-sm font-black shadow-md transition">درخواست رزرو تور</Link>
        <Link href="/tours" className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-lg border border-border text-xs font-bold text-text-muted hover:border-tour hover:text-tour transition"><Home className="w-3.5 h-3.5" />مشاهده همه تورها</Link>
      </div>
    </div>
  );
}
