"use client";
import { faDigits } from "@/lib/api/hotels";
import { RATE_KEYS, type RateKey } from "@/lib/pricing/tour-rates";
import { CUR_LABEL } from "@/components/tours/explorer/theme";

const RATE_LABEL: Record<RateKey, string> = {
  double: "دبل / نفر", single: "سینگل", extraBed: "تخت اضافه", childNoBed: "کودک بدون تخت", infant: "نوزاد",
};

function CurrencyBadge({ cur, isPrimary }: { cur: string; isPrimary: boolean }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[12px] font-black ${isPrimary ? "bg-tour/10 text-tour" : "bg-primary/10 text-primary"}`}>{CUR_LABEL[cur] || cur}</span>;
}
function PriceCell({ final, original }: { final: number; original: number }) {
  return (
    <span className="block tabular-nums">
      <span className="block text-[16px] font-extrabold leading-tight text-text-strong">{faDigits(final.toLocaleString("en-US"))}</span>
      {original > final && <span className="block text-[12px] font-bold text-text-subtle line-through">{faDigits(original.toLocaleString("en-US"))}</span>}
    </span>
  );
}

export default function TourRateTable({ currencies, primary, rate }: {
  currencies: string[]; primary: string; rate: (cur: string, key: RateKey) => { final: number; original: number };
}) {
  const visibleKeys = RATE_KEYS.filter((k) => currencies.some((cur) => { const r = rate(cur, k); return r.final > 0 || r.original > 0; }));
  if (!visibleKeys.length) return null;
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-border/70 md:block">
        <table className="w-full text-right">
          <thead>
            <tr className="bg-bg-sec/80">
              <th className="px-3 py-2.5 text-[12px] font-bold text-text-subtle">ارز</th>
              {visibleKeys.map((k) => <th key={k} className="whitespace-nowrap px-3 py-2.5 text-[12px] font-bold text-text-muted">{RATE_LABEL[k]}</th>)}
            </tr>
          </thead>
          <tbody>
            {currencies.map((cur) => (
              <tr key={cur} className="border-t border-border/60 transition-colors hover:bg-bg-sec/40">
                <td className="px-3 py-2.5"><CurrencyBadge cur={cur} isPrimary={cur === primary} /></td>
                {visibleKeys.map((k) => { const r = rate(cur, k); return <td key={k} className="whitespace-nowrap px-3 py-2.5"><PriceCell final={r.final} original={r.original} /></td>; })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="overflow-hidden rounded-xl border border-border/70 md:hidden">
        <table className="w-full table-fixed text-right">
          <thead>
            <tr className="bg-bg-sec/80">
              <th className="w-[34%] px-2.5 py-2 text-[12px] font-bold text-text-subtle">نرخ</th>
              {currencies.map((cur) => <th key={cur} className="px-2.5 py-2"><CurrencyBadge cur={cur} isPrimary={cur === primary} /></th>)}
            </tr>
          </thead>
          <tbody>
            {visibleKeys.map((k) => (
              <tr key={k} className="border-t border-border/60">
                <td className="px-2.5 py-2 text-[12px] font-bold text-text-muted">{RATE_LABEL[k]}</td>
                {currencies.map((cur) => { const r = rate(cur, k); return <td key={cur} className="px-2.5 py-2"><PriceCell final={r.final} original={r.original} /></td>; })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
