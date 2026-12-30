import Link from "next/link";
import { MapPin, Compass, ArrowLeft } from "lucide-react";
export default function ArticleFactsBox({ facts, destination }: { facts: { label: string; value: string }[]; destination?: string | null }) {
  if (!facts.length && !destination) return null;
  return (
    <div className="mt-8 space-y-4">
      {facts.length > 0 && (
        <div className="rounded-xl border border-border bg-bg-sec/50 p-4 md:p-5">
          <p className="mb-3 flex items-center gap-2 text-sm font-extrabold text-text-strong"><MapPin className="h-4 w-4 text-primary" />اطلاعات مقصد</p>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {facts.map((f) => (
              <div key={f.label} className="flex items-center justify-between rounded-lg border border-border/60 bg-white px-3 py-2">
                <dt className="text-xs text-text-muted">{f.label}</dt>
                <dd className="text-xs font-bold text-text-strong">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {destination && (
        <div className="rounded-xl border border-primary/25 bg-gradient-to-l from-primary-lightest/70 to-white p-4 md:p-5">
          <p className="flex items-center gap-2 text-sm font-extrabold text-text-strong"><Compass className="h-4 w-4 text-primary" />سفر به {destination} را برنامه‌ریزی کن</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/tours" className="ns-btn ns-btn-sm ns-btn-primary">تورها <ArrowLeft className="h-4 w-4" /></Link>
            <Link href="/hotels" className="ns-btn ns-btn-sm ns-btn-outline">هتل‌ها</Link>
            <Link href="/visas" className="ns-btn ns-btn-sm ns-btn-outline">ویزا</Link>
          </div>
        </div>
      )}
    </div>
  );
}
