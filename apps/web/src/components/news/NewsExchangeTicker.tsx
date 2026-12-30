"use client";
import { Coins, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useExchangeRates } from "@/components/exchange/use-exchange-rates";
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";

const CODES = ["USD", "EUR", "GBP", "AED", "TRY"];
const faNum = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

/** نوار نرخ ارز ویژه صفحه اخبار — داده از Node Core (exchange/rates) */
export default function NewsExchangeTicker() {
  const { rates, updatedAt, loading } = useExchangeRates();
  const items = CODES.map((c) => rates.find((r) => r.code === c)).filter(Boolean) as typeof rates;

  if (loading) {
    return (
      <section className="rounded-2xl border border-border bg-white p-4 md:p-5 shadow-sm animate-pulse">
        <div className="h-4 w-40 rounded bg-bg-sec mb-4" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-bg-sec" />)}
        </div>
      </section>
    );
  }
  if (items.length === 0) return null;

  const last = items[0];
  const stamp = last?.provider_date && last?.provider_time
    ? `${last.provider_date} • ${last.provider_time}`
    : updatedAt ? formatJalaliDate(new Date(updatedAt)) : "";

  return (
    <section className="rounded-2xl border border-border bg-gradient-to-l from-primary-lightest/70 via-white to-white p-4 md:p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-primary-lightest flex items-center justify-center">
            <Coins className="w-4 h-4 text-primary" />
          </span>
          <h2 className="text-sm md:text-base font-extrabold text-text-strong">نبض بازار سفر</h2>
          <span className="hidden sm:inline text-[11px] text-text-muted">نرخ روز ارز مسافرتی</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
            <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" /> زنده
          </span>
        </div>
        {stamp && <span className="text-[11px] tabular-nums text-text-muted">بروزرسانی: {stamp}</span>}
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto snap-x snap-mandatory pb-1 scrollbar-hide sm:grid sm:grid-cols-3 lg:grid-cols-5 sm:gap-3 sm:overflow-visible sm:pb-0">
        {items.map((r) => {
          const ch = r.change_percent;
          const up = (ch ?? 0) > 0;
          const down = (ch ?? 0) < 0;
          return (
            <div key={r.code} className="min-w-[150px] sm:min-w-0 snap-start rounded-xl border border-border/70 bg-white p-3 shadow-sm">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] font-bold text-text-muted truncate">{r.name_fa}</span>
                <span className="text-[10px] font-black text-text-subtle" dir="ltr">{r.code}</span>
              </div>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <div className="text-[15px] font-black tabular-nums text-text-strong">
                  {faNum(Math.round(r.price_toman))}
                  <span className="ms-1 text-[10px] font-bold text-text-muted">تومان</span>
                </div>
                <span
                  dir="ltr"
                  className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    up ? "bg-success/10 text-success" : down ? "bg-danger/10 text-danger" : "bg-bg-sec text-text-subtle"
                  }`}
                >
                  {up ? <TrendingUp className="w-3 h-3" /> : down ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                  {ch != null ? `${faDigits(Math.abs(ch).toFixed(1))}٪` : "—"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[10px] text-text-subtle">
        نرخ‌ها تقریبی و صرفاً جهت اطلاع است؛ مبلغ نهایی هنگام ثبت سفارش توسط سیستم محاسبه می‌شود.
      </p>
    </section>
  );
}