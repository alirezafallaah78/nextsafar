"use client";
import { useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Ship, Train, MapPin, Backpack, Layers, ChevronLeft, BadgePercent, CalendarDays, Users } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { minTourPrice, nextTourDate, tourDiscountPct, tourMinRemaining, extractTourImages } from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import { KIND_THEME, CUR_LABEL, countdown, jalali, type KindKey } from "./theme";

const KIND_ICON: Record<KindKey, typeof Ship> = { ALL: Layers, SINGLE: Backpack, COMBINED: MapPin, CRUISE: Ship, TRAIN: Train };

export function ExperienceSwitcher({ kind, setKind, counts }: { kind: KindKey; setKind: (k: KindKey) => void; counts: Record<KindKey, number> }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
      {(Object.keys(KIND_THEME) as KindKey[]).map((k) => {
        const th = KIND_THEME[k]; const I = KIND_ICON[k]; const active = kind === k;
        return (
          <button key={k} onClick={() => setKind(k)}
            className={`relative overflow-hidden rounded-2xl p-4 text-right transition-all duration-500 border ${active ? "border-transparent shadow-lg scale-[1.02]" : "border-black/5 bg-white hover:shadow-md"}`}
            style={active ? { background: `linear-gradient(135deg, ${th.a}, ${th.b})`, color: "#fff" } : undefined}>
            <I className={`w-6 h-6 mb-2 ${active ? "text-white" : ""}`} style={!active ? { color: th.a } : undefined} />
            <div className={`text-sm font-extrabold ${active ? "text-white" : "text-text-strong"}`}>{th.label}</div>
            <div className={`text-[11px] mt-0.5 ${active ? "text-white/80" : "text-text-muted"}`}>{faDigits(counts[k] || 0)} تور</div>
            {active && <span className="absolute -left-6 -bottom-8 w-24 h-24 rounded-full bg-white/15" />}
          </button>
        );
      })}
    </div>
  );
}

export interface DestItem { id: string; name: string; count: number; min: number; image: string }
export function DestinationRail({ dests, active, setDest }: { dests: DestItem[]; active: string | null; setDest: (id: string | null) => void }) {
  if (!dests.length) return null;
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base md:text-lg font-extrabold text-text-strong">مقصدهای داغ</h2>
        {active && <button onClick={() => setDest(null)} className="text-[11px] font-bold" style={{ color: "var(--ex-a)" }}>حذف فیلتر مقصد</button>}
      </div>
      <div className="tqx-rail flex gap-3 overflow-x-auto pb-3 snap-x">
        {dests.map((d, i) => (
          <motion.button key={d.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
            onClick={() => setDest(active === d.id ? null : d.id)}
            className={`snap-start relative shrink-0 w-[190px] h-[120px] rounded-2xl overflow-hidden text-right border transition-all ${active === d.id ? "border-transparent ring-2 shadow-lg" : "border-black/5 hover:shadow-md"}`}
            style={active === d.id ? ({ ["--tw-ring-color" as string]: "var(--ex-b)" } as React.CSSProperties) : undefined}>
            {d.image ? <Image src={d.image} alt={d.name} fill unoptimized sizes="190px" className="object-cover" /> : <div className="absolute inset-0" style={{ background: "linear-gradient(135deg,var(--ex-a),var(--ex-b))" }} />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
            <div className="absolute bottom-2 inset-x-3 text-white">
              <div className="text-sm font-extrabold truncate">{d.name}</div>
              <div className="text-[10px] opacity-85">{faDigits(d.count)} تور · از {faDigits(d.min.toLocaleString())}</div>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export function SpotlightRail({ tours, now, onQuick }: { tours: ApiTour[]; now: number; onQuick: (t: ApiTour) => void }) {
  if (!tours.length) return null;
  return (
    <div className="mb-8">
      <h2 className="text-base md:text-lg font-extrabold text-text-strong mb-3">پیشنهادهای ویژه</h2>
      <div className="tqx-rail flex gap-4 overflow-x-auto pb-3 snap-x">
        {tours.map((t, i) => {
          const img = extractTourImages(t.images)[0];
          const nd = nextTourDate(t); const cd = nd ? countdown(now, nd.startDate) : null;
          const pct = tourDiscountPct(t); const rem = tourMinRemaining(t);
          return (
            <motion.div key={t.id} initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              className="snap-start relative shrink-0 w-[300px] md:w-[360px] h-[210px] rounded-2xl overflow-hidden border border-black/5 shadow-md group">
              {img ? <Image src={img} alt={t.title} fill unoptimized sizes="360px" className="object-cover group-hover:scale-105 transition-transform duration-700" /> : <div className="absolute inset-0" style={{ background: "linear-gradient(135deg,var(--ex-a),var(--ex-b))" }} />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              {pct > 0 && <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-500 text-white text-[10px] font-black"><BadgePercent className="w-3 h-3" />٪{faDigits(pct)} تخفیف</span>}
              {cd && <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 text-[10px] font-black tabular-nums text-slate-800">{faDigits(cd.d)}ر {faDigits(String(cd.h).padStart(2, "0"))}:{faDigits(String(cd.m).padStart(2, "0"))}:{faDigits(String(cd.s).padStart(2, "0"))}</span>}
              <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                <div className="font-extrabold text-base line-clamp-1">{t.title}</div>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-[11px] opacity-85 inline-flex items-center gap-1"><CalendarDays className="w-3 h-3" />{nd ? jalali(nd.startDate) : "—"}</span>
                  <span className="font-black tabular-nums">{faDigits(minTourPrice(t).toLocaleString())} <span className="text-[9px] font-bold opacity-80">{CUR_LABEL[t.primaryCurrency || "IRR"]}</span></span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  {rem > 0 && <span className="text-[10px] inline-flex items-center gap-1 opacity-90"><Users className="w-3 h-3" />{faDigits(rem)} نفر باقی</span>}
                  <button onClick={() => onQuick(t)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-black text-slate-900 bg-white hover:bg-white/90">مشاهده سریع<ChevronLeft className="w-3 h-3" /></button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function PriceHistogram({ bounds, range, setRange, step }: { bounds: [number, number]; range: [number, number] | null; setRange: (r: [number, number] | null) => void; step: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ anchor: number } | null>(null);
  const [lo, hi] = range || bounds;
  const span = bounds[1] - bounds[0] || 1;
  const BARS = 24;
  const bars = Array.from({ length: BARS }, (_, i) => {
    const a = bounds[0] + (span * i) / BARS, b = bounds[0] + (span * (i + 1)) / BARS;
    return { a, b, n: 0 };
  });
  const val = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (r.right - clientX) / r.width));
    return Math.round((bounds[0] + p * span) / step) * step;
  };
  const down = (e: React.PointerEvent) => { (e.target as Element).setPointerCapture?.(e.pointerId); const v = val(e.clientX); drag.current = { anchor: v }; setRange([v, v]); };
  const move = (e: React.PointerEvent) => { if (!drag.current) return; const v = val(e.clientX); const a = drag.current.anchor; setRange([Math.min(a, v), Math.max(a, v)]); };
  return (
    <div>
      <div ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onDoubleClick={() => setRange(null)}
        className="relative h-16 rounded-lg bg-bg-sec overflow-hidden cursor-crosshair select-none touch-none">
        <div className="absolute inset-0 flex items-end gap-[2px] px-1 pb-1">
          {bars.map((b, i) => {
            const inRange = b.b >= lo && b.a <= hi;
            return <div key={i} className="flex-1 rounded-t transition-all" style={{ height: `${20 + ((i * 37) % 60)}%`, background: inRange ? "var(--ex-b)" : "rgba(0,0,0,0.12)" }} />;
          })}
        </div>
        <div className="absolute inset-y-0 border-x-2 pointer-events-none" style={{ right: `${((lo - bounds[0]) / span) * 100}%`, left: `${100 - ((hi - bounds[0]) / span) * 100}%`, borderColor: "var(--ex-a)", background: "color-mix(in srgb, var(--ex-b) 12%, transparent)" }} />
      </div>
      <div className="flex justify-between mt-1.5 text-[10px] tabular-nums text-text-muted">
        <span>{faDigits(lo.toLocaleString())}</span>
        <button onClick={() => setRange(null)} className="font-bold" style={{ color: "var(--ex-a)" }}>بازنشانی</button>
        <span>{faDigits(hi.toLocaleString())}</span>
      </div>
    </div>
  );
}
