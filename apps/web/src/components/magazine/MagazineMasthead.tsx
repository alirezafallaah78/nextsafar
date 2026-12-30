"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Newspaper, MapPin, Sparkles, NotebookPen } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";

interface Props { guideCount: number; newsCount: number; countryCount: number }

/** سردر روزنامه‌ای مجله — بدون هیروِ تصویری */
export default function MagazineMasthead({ guideCount, newsCount, countryCount }: Props) {
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(new Intl.DateTimeFormat("fa-IR", { weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(new Date()));
  }, []);

  const stats = [
    { icon: BookOpen, value: guideCount, label: "راهنمای سفر" },
    { icon: Newspaper, value: newsCount, label: "خبر گردشگری" },
    { icon: MapPin, value: countryCount, label: "کشور تحت پوشش" },
  ];

  return (
    <section className="relative overflow-hidden border-b border-border">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(67,171,255,0.12)_1px,transparent_0)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]" />
      <div className="ns-container relative py-8 md:py-12">
        <div className="mb-3 flex items-center justify-between gap-3 text-[11px] text-text-muted md:text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-primary">
            <Sparkles className="h-3.5 w-3.5" /> مجلهٔ سفر بعدی ایرانیان
          </span>
          <span className="tabular-nums">{today}</span>
        </div>

        <div className="border-y-4 border-double border-text-strong/60 py-6 text-center md:py-9">
          <h1 className="gradient-text text-4xl font-black leading-tight sm:text-5xl md:text-6xl">مجلهٔ سفر</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-text-muted md:mt-4 md:text-lg">
            از راهنمای کامل مقصدها تا تازه‌ترین اخبار گردشگری؛ و به‌زودی، خاطرات واقعی مسافران — همه در یک مجله.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-3 divide-x divide-x-reverse divide-divider rounded-xl border border-border bg-white shadow-sm">
          {stats.map((s) => { const Icon = s.icon; return (
            <div key={s.label} className="flex flex-col items-center gap-1 px-2 py-4">
              <Icon className="h-4 w-4 text-primary" />
              <span className="text-lg font-black tabular-nums text-text-strong md:text-2xl">{faDigits(s.value)}</span>
              <span className="text-[10px] text-text-muted md:text-xs">{s.label}</span>
            </div>
          ); })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link href="/magazine/guide" className="ns-chip !py-2 !text-xs"><BookOpen className="h-3.5 w-3.5 text-primary" /> راهنمای سفر</Link>
          <Link href="/magazine/news" className="ns-chip !py-2 !text-xs"><Newspaper className="h-3.5 w-3.5 text-primary" /> اخبار گردشگری</Link>
          <span className="ns-chip cursor-default border-dashed !py-2 !text-xs opacity-70">
            <NotebookPen className="h-3.5 w-3.5 text-tour" /> خاطرات سفر
            <span className="ns-badge ns-badge-warning !text-[9px]">به‌زودی</span>
          </span>
        </div>
      </div>
    </section>
  );
}
