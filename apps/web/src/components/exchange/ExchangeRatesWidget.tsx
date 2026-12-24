"use client";
import { Coins } from "lucide-react";
import { useExchangeRates } from "./use-exchange-rates";
import { formatFa } from "@/lib/api/home";
import { formatJalaliDate } from "@/lib/utils/jalali";

const DEFAULT_CODES = ["USD", "EUR", "GBP", "AED", "TRY"];

export default function ExchangeRatesWidget({ codes = DEFAULT_CODES, title = "نرخ روز ارز" }: { codes?: string[]; title?: string }) {
  const { rates, updatedAt, loading } = useExchangeRates();
  const items = codes.map((c) => rates.find((r) => r.code === c)).filter(Boolean) as typeof rates;
  if (loading || items.length === 0) return null;
  const last = items[0];
  const stamp = last?.provider_date && last?.provider_time
    ? `${last.provider_date} • ${last.provider_time}`
    : updatedAt ? formatJalaliDate(new Date(updatedAt)) : "";
  return (
    <section className="rounded-2xl border border-border bg-white p-4 shadow-sm md:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-text-strong md:text-base">
          <Coins className="h-4 w-4 text-primary" />{title}
        </h2>
        {stamp && <span className="text-[11px] tabular-nums text-text-muted">بروزرسانی: {stamp}</span>}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((r) => (
          <div key={r.code} className="rounded-xl border border-border/60 bg-bg-sec p-3">
            <div className="text-[12px] font-bold text-text-muted">{r.name_fa}</div>
            <div className="mt-1 text-[15px] font-black tabular-nums text-text-strong">
              {formatFa(Math.round(r.price_toman))} <span className="text-[10px] font-bold text-text-muted">تومان</span>
            </div>
            <div className="mt-0.5 text-[10px] tabular-nums text-text-subtle">{formatFa(Math.round(r.price_rial))} ریال</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[10px] text-text-subtle">نرخ‌ها تقریبی و صرفاً جهت اطلاع است؛ مبلغ نهایی هنگام ثبت درخواست توسط سیستم محاسبه می‌شود.</p>
    </section>
  );
}
