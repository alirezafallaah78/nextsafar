"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, CalendarDays, Users, Check, MapPin, Clock, Plane, Hotel, Bus, Ship, Train, Backpack, BadgePercent } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { extractTourImages, tourNights, tourMinRemaining, tourDiscountPct, TOUR_KIND_LABEL } from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import { CUR_LABEL, RATE_ROWS, SEG_LABEL, activeDates, currenciesOf, rateOf, jalali, routeStops } from "./theme";

const SEG_ICON: Record<string, typeof Plane> = { FLIGHT: Plane, HOTEL: Hotel, TRANSFER: Bus, TRAIN: Train, CRUISE: Ship };

export function QuickView({ tour, onClose }: { tour: ApiTour | null; onClose: () => void }) {
  const [di, setDi] = useState(0);
  const [gi, setGi] = useState(0);
  useEffect(() => { setDi(0); setGi(0); }, [tour?.id]);
  const dates = tour ? activeDates(tour) : [];
  const d = dates[di];
  const imgs = tour ? extractTourImages(tour.images) : [];
  const curs = tour ? currenciesOf(tour) : [];
  const stops = tour ? routeStops(tour) : [];

  return (
    <AnimatePresence>
      {tour && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[950]" />
          <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", damping: 28, stiffness: 260 }}
            className="tqx-drawer fixed inset-y-0 left-0 z-[960] w-full max-w-[480px] bg-white shadow-2xl overflow-y-auto">
            <div className="relative h-[220px] bg-bg-sec">
              {imgs.length ? <Image src={imgs[gi]} alt={tour.title} fill unoptimized sizes="480px" className="object-cover" /> : <div className="absolute inset-0" style={{ background: "linear-gradient(135deg,var(--ex-a),var(--ex-b))" }} />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <button onClick={onClose} className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/90 grid place-items-center text-slate-700 hover:bg-white"><X className="w-4 h-4" /></button>
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-black text-white" style={{ background: "var(--ex-a)" }}>{TOUR_KIND_LABEL[tour.tourKind || "SINGLE"]}</span>
              <div className="absolute bottom-3 inset-x-4">
                <h3 className="text-white font-extrabold text-lg leading-tight line-clamp-2">{tour.title}</h3>
                <div className="text-white/80 text-[11px] mt-1 inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{stops.join(" ← ") || tour.destination?.name}</div>
              </div>
              {imgs.length > 1 && <div className="absolute bottom-3 left-4 flex gap-1">{imgs.slice(0, 6).map((_, k) => <button key={k} onClick={() => setGi(k)} className={`h-1.5 rounded-full transition-all ${k === gi ? "w-5 bg-white" : "w-1.5 bg-white/50"}`} />)}</div>}
            </div>

            <div className="p-5 space-y-5">
              <div className="flex flex-wrap gap-2 text-[11px]">
                {tourNights(tour) > 0 && <span className="px-2.5 py-1 rounded-md bg-bg-sec inline-flex items-center gap-1"><Clock className="w-3 h-3" />{faDigits(tourNights(tour))} شب</span>}
                {tour.vehicle && <span className="px-2.5 py-1 rounded-md bg-bg-sec">{tour.vehicle.name}</span>}
                {tourDiscountPct(tour) > 0 && <span className="px-2.5 py-1 rounded-md bg-red-500 text-white inline-flex items-center gap-1"><BadgePercent className="w-3 h-3" />٪{faDigits(tourDiscountPct(tour))}</span>}
                {tourMinRemaining(tour) > 0 && <span className="px-2.5 py-1 rounded-md bg-bg-sec inline-flex items-center gap-1"><Users className="w-3 h-3" />{faDigits(tourMinRemaining(tour))} نفر</span>}
              </div>

              {stops.length > 1 && (
                <div>
                  <h4 className="text-xs font-black text-text-strong mb-2">مسیر سفر</h4>
                  <div className="flex items-center flex-wrap gap-1">
                    {stops.map((s, k) => (
                      <span key={k} className="inline-flex items-center gap-1">
                        <span className="px-2 py-1 rounded-md text-[10px] font-bold text-white" style={{ background: k === 0 ? "var(--ex-a)" : "var(--ex-b)" }}>{s}</span>
                        {k < stops.length - 1 && <ChevronLeft className="w-3 h-3 text-text-muted" />}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {dates.length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-text-strong mb-2 inline-flex items-center gap-1"><CalendarDays className="w-3 h-3" />تاریخ و نرخ‌ها</h4>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {dates.slice(0, 6).map((x, k) => (
                      <button key={x.id} onClick={() => setDi(k)} className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${k === di ? "text-white" : "bg-bg-sec text-text"}`} style={k === di ? { background: "var(--ex-a)" } : undefined}>{jalali(x.startDate)}</button>
                    ))}
                  </div>
                  {curs.map((c) => (
                    <div key={c} className="mb-2 rounded-lg border border-black/5 overflow-hidden">
                      <div className="px-3 py-1.5 text-[10px] font-black bg-bg-sec text-text-muted">{CUR_LABEL[c] || c}</div>
                      {RATE_ROWS.map((r) => (
                        <div key={r.k} className="flex justify-between px-3 py-1.5 text-[11px] border-t border-black/5">
                          <span className="text-text-muted">{r.label}</span>
                          <span className="font-bold tabular-nums text-text-strong">{faDigits(rateOf(tour, d, c, r.k).toLocaleString())}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {(tour.cruiseSegments || []).length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-text-strong mb-2">بخش‌ها</h4>
                  <div className="space-y-1.5">
                    {(tour.cruiseSegments || []).map((s) => { const I = SEG_ICON[s.kind] || Plane; return (
                      <div key={s.id} className="flex items-center gap-2 text-[11px] text-text rounded-md bg-bg-sec px-2.5 py-1.5">
                        <I className="w-3.5 h-3.5" style={{ color: "var(--ex-a)" }} />{SEG_LABEL[s.kind] || s.kind}{s.label ? ` — ${s.label}` : ""}
                        {s.kind === "HOTEL" && s.nights > 0 && <span className="text-text-muted">· {faDigits(s.nights)} شب</span>}
                      </div>); })}
                  </div>
                </div>
              )}

              {(tour.services || []).length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {(tour.services || []).filter((s) => s.isIncluded).slice(0, 6).map((s, k) => (
                    <span key={k} className="inline-flex items-center gap-1 text-[10px] text-text"><Check className="w-3 h-3 text-emerald-600" />{s.name}</span>
                  ))}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Link href={`/tours/${tour.slug}`} className="flex-1 text-center py-3 rounded-lg text-white text-sm font-black" style={{ background: "var(--ex-a)" }}>صفحه کامل تور</Link>
                <Link href="/contact-us" className="flex-1 text-center py-3 rounded-lg border border-black/10 text-sm font-black text-text-strong hover:bg-bg-sec">درخواست رزرو</Link>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function CompareModal({ tours, onClose, onRemove }: { tours: ApiTour[]; onClose: () => void; onRemove: (id: string) => void }) {
  const rows: { label: string; get: (t: ApiTour) => string }[] = [
    { label: "نوع", get: (t) => TOUR_KIND_LABEL[t.tourKind || "SINGLE"] },
    { label: "مدت", get: (t) => tourNights(t) > 0 ? `${faDigits(tourNights(t))} شب` : "—" },
    { label: "نزدیک‌ترین حرکت", get: (t) => { const d = activeDates(t)[0]; return d ? jalali(d.startDate) : "—"; } },
    { label: "قیمت اصلی", get: (t) => { const d = activeDates(t)[0]; return faDigits(rateOf(t, d, t.primaryCurrency || "IRR", "double").toLocaleString()) + " " + (CUR_LABEL[t.primaryCurrency || "IRR"] || ""); } },
    { label: "قیمت ارز دوم", get: (t) => t.secondaryCurrency ? faDigits(rateOf(t, activeDates(t)[0], t.secondaryCurrency, "double").toLocaleString()) + " " + (CUR_LABEL[t.secondaryCurrency] || "") : "—" },
    { label: "ظرفیت باقی", get: (t) => tourMinRemaining(t) > 0 ? `${faDigits(tourMinRemaining(t))} نفر` : "—" },
    { label: "تخفیف", get: (t) => tourDiscountPct(t) > 0 ? `٪${faDigits(tourDiscountPct(t))}` : "—" },
    { label: "کابین/کوپه", get: (t) => (t.cabinCategories || []).length ? faDigits((t.cabinCategories || []).length) : "—" },
    { label: "خدمات شامل", get: (t) => faDigits((t.services || []).filter((s) => s.isIncluded).length) },
  ];
  return (
    <AnimatePresence>
      {tours.length > 0 && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[950]" />
          <motion.div initial={{ opacity: 0, y: 40, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 40, scale: 0.97 }}
            className="fixed inset-x-4 top-[8vh] bottom-[8vh] md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-[860px] z-[960] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-black/5">
              <h3 className="font-extrabold text-text-strong">مقایسه تورها</h3>
              <button onClick={onClose} className="w-9 h-9 rounded-full bg-bg-sec grid place-items-center text-slate-600 hover:bg-black/10"><X className="w-4 h-4" /></button>
            </div>
            <div className="overflow-auto tqx-drawer flex-1">
              <table className="w-full text-right text-xs">
                <thead><tr>
                  <th className="p-3 bg-bg-sec text-text-muted font-bold sticky right-0">ویژگی</th>
                  {tours.map((t) => (
                    <th key={t.id} className="p-3 bg-bg-sec min-w-[160px]">
                      <div className="font-extrabold text-text-strong line-clamp-2">{t.title}</div>
                      <button onClick={() => onRemove(t.id)} className="mt-1 text-[10px] text-red-500 font-bold">حذف</button>
                    </th>
                  ))}
                </tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.label} className="border-t border-black/5">
                    <td className="p-3 font-bold text-text-muted sticky right-0 bg-white">{r.label}</td>
                    {tours.map((t) => <td key={t.id} className="p-3 tabular-nums text-text-strong font-bold">{r.get(t)}</td>)}
                  </tr>))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
