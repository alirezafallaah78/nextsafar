"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, CalendarDays, Users, Check, MapPin, Clock, Plane, Hotel, Bus, Ship, Train, BadgePercent } from "lucide-react";
import ModalCloseButton from "@/components/shared/common/ModalCloseButton";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { useFocusTrap } from "@/hooks/use-focus-trap";
import { originalRate } from "@/lib/pricing/tour-rates";
import { faDigits } from "@/lib/api/hotels";
import { extractTourImages, tourNights, tourMinRemaining, tourDiscountPct, TOUR_KIND_LABEL } from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import { CUR_LABEL, RATE_ROWS, SEG_LABEL, activeDates, currenciesOf, rateOf, jalali, routeStops } from "./theme";
import { TourCta, TourChip } from "../ui/buttons";

const SEG_ICON: Record<string, typeof Plane> = { FLIGHT: Plane, HOTEL: Hotel, TRANSFER: Bus, TRAIN: Train, CRUISE: Ship };


export function QuickView({ tour, onClose }: { tour: ApiTour | null; onClose: () => void }) {
  const [di, setDi] = useState(0);
  const [gi, setGi] = useState(0);
  useEffect(() => { setDi(0); setGi(0); }, [tour?.id]);
  useScrollLock(Boolean(tour));
  const trapRef = useFocusTrap<HTMLElement>(Boolean(tour));

  const dates = tour ? activeDates(tour) : [];
  const d = dates[di];
  const imgs = tour ? extractTourImages(tour.images) : [];
  const curs = tour ? currenciesOf(tour) : [];
  const stops = tour ? routeStops(tour) : [];

  return (
    <AnimatePresence>
      {tour && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
            className="fixed inset-0 z-[950] bg-black/50 backdrop-blur-sm" />
          <motion.aside ref={trapRef}
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            role="dialog" aria-modal="true" aria-label={tour.title}
            className="fixed inset-y-0 left-0 z-[960] flex w-full max-w-[480px] flex-col overflow-hidden bg-white shadow-2xl">

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div className="relative h-[190px] bg-bg-sec sm:h-[220px]">
                {imgs.length ? <Image src={imgs[gi]} alt={tour.title} fill unoptimized sizes="(max-width: 480px) 100vw, 480px" className="object-cover" />
                  : <div className="absolute inset-0" style={{ background: "var(--ex-a)" }} />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />

                {/* دکمه بستن — همان کامپوننت مودال گالری */}
                <div className="absolute left-3 top-3 z-10"><ModalCloseButton onClick={onClose} /></div>

                <span className="absolute right-3 top-3 max-w-[60%] truncate rounded-full px-2.5 py-1 text-[12px] font-black text-white" style={{ background: "var(--ex-a)" }}>
                  {TOUR_KIND_LABEL[tour.tourKind || "SINGLE"]}
                </span>
                <div className="absolute inset-x-4 bottom-3">
                  <h3 className="line-clamp-2 text-base font-extrabold leading-tight text-white sm:text-lg">{tour.title}</h3>
                  <div className="mt-1 inline-flex max-w-full items-center gap-1 text-[12px] text-white/85">
                    <MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{stops.join(" ← ") || tour.destination?.name}</span>
                  </div>
                </div>
                {imgs.length > 1 && (
                  <div className="absolute bottom-3 left-4 flex gap-1">
                    {imgs.slice(0, 6).map((_, k) => (
                      <button key={k} onClick={() => setGi(k)} aria-label={`تصویر ${k + 1}`}
                        className={`h-2.5 rounded-full transition-all ${k === gi ? "w-5 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"}`} />
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4 p-4 sm:space-y-5 sm:p-5">
                <div className="flex flex-wrap gap-1.5 text-[12px]">
                  {tourNights(tour) > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-bg-sec px-2.5 py-1"><Clock className="h-3 w-3" />{faDigits(tourNights(tour))} شب</span>}
                  {tour.vehicle && <span className="max-w-full truncate rounded-md bg-bg-sec px-2.5 py-1">{tour.vehicle.name}</span>}
                  {tourDiscountPct(tour) > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-danger px-2.5 py-1 text-white"><BadgePercent className="h-3 w-3" />٪{faDigits(tourDiscountPct(tour))}</span>}
                  {tourMinRemaining(tour) > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-bg-sec px-2.5 py-1"><Users className="h-3 w-3" />{faDigits(tourMinRemaining(tour))} نفر</span>}
                </div>

                {stops.length > 1 && (
                  <div>
                    <h4 className="mb-2 text-[13px] font-black text-text-strong">مسیر سفر</h4>
                    <div className="flex flex-wrap items-center gap-1">
                      {stops.map((s, k) => (
                        <span key={k} className="inline-flex items-center gap-1">
                          <span className="max-w-[160px] truncate rounded-md px-2 py-1 text-[12px] font-bold text-white" style={{ background: k === 0 ? "var(--ex-a)" : "var(--ex-b)" }}>{s}</span>
                          {k < stops.length - 1 && <ChevronLeft className="h-3 w-3 text-text-muted" />}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {dates.length > 0 && (
                  <div>
                    <h4 className="mb-2 inline-flex items-center gap-1 text-[13px] font-black text-text-strong"><CalendarDays className="h-3 w-3" />تاریخ و نرخ‌ها</h4>
                    <div className="mb-3 flex snap-x gap-1.5 overflow-x-auto overscroll-x-contain pb-1 scrollbar-hide sm:flex-wrap sm:overflow-visible sm:pb-0">
                      {dates.slice(0, 6).map((x, k) => (
                        <TourChip key={x.id} active={k === di} onClick={() => setDi(k)} className="shrink-0 snap-start">{jalali(x.startDate)}</TourChip>
                      ))}
                    </div>
                    {curs.map((c) => (
                      <div key={c} className="mb-2 overflow-hidden rounded-lg border border-border">
                        <div className="bg-bg-sec px-3 py-1.5 text-[12px] font-black text-text-muted">{CUR_LABEL[c] || c}</div>
                        {RATE_ROWS.map((r) => (
                          <div key={r.k} className="flex items-center justify-between gap-2 border-t border-border/70 px-3 py-2 text-[12px]">
                            <span className="shrink-0 text-text-muted">{r.label}</span>
                            <span className="flex items-baseline gap-1.5 tabular-nums"><span className="font-bold text-text-strong">{faDigits(rateOf(tour, d, c, r.k).toLocaleString("en-US"))}</span>{originalRate(d, c, r.k, Number(tour.discounts?.[c]) || 0) > rateOf(tour, d, c, r.k) && (<span className="text-[11px] font-bold text-text-subtle line-through">{faDigits(originalRate(d, c, r.k, Number(tour.discounts?.[c]) || 0).toLocaleString("en-US"))}</span>)}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {(tour.cruiseSegments || []).length > 0 && (
                  <div>
                    <h4 className="mb-2 text-[13px] font-black text-text-strong">بخش‌ها</h4>
                    <div className="space-y-1.5">
                      {(tour.cruiseSegments || []).map((s) => {
                        const I = SEG_ICON[s.kind] || Plane;
                        return (
                          <div key={s.id} className="flex items-start gap-2 rounded-md bg-bg-sec px-2.5 py-2 text-[12px] text-text">
                            <I className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--ex-a)" }} />
                            <span className="min-w-0">
                              {SEG_LABEL[s.kind] || s.kind}{s.label ? ` — ${s.label}` : ""}
                              {s.kind === "HOTEL" && s.nights > 0 && <span className="text-text-muted"> · {faDigits(s.nights)} شب</span>}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(tour.services || []).length > 0 && (
                  <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
                    {(tour.services || []).filter((s) => s.isIncluded).slice(0, 6).map((s, k) => (
                      <span key={k} className="inline-flex items-start gap-1 text-[12px] text-text">
                        <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" /><span className="min-w-0 break-words">{s.name}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 border-t border-border bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4">
              <div className="flex gap-2">
                <TourCta href={`/tours/${tour.slug}`} size="md" fullWidth>صفحه کامل تور</TourCta>
                <TourCta href={`/contact-us?tour=${encodeURIComponent(tour.slug)}`} variant="outline" size="md" fullWidth>درخواست رزرو</TourCta>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function CompareModal({ open, tours, onClose, onRemove }: { open: boolean; tours: ApiTour[]; onClose: () => void; onRemove: (id: string) => void }) {
  useScrollLock(open && tours.length > 0);
  const trapRef = useFocusTrap<HTMLDivElement>(open && tours.length > 0);
  const rows: { label: string; get: (t: ApiTour) => string }[] = [
    { label: "نوع", get: (t) => TOUR_KIND_LABEL[t.tourKind || "SINGLE"] },
    { label: "مدت", get: (t) => tourNights(t) > 0 ? `${faDigits(tourNights(t))} شب` : "—" },
    { label: "نزدیک‌ترین حرکت", get: (t) => { const d = activeDates(t)[0]; return d ? jalali(d.startDate) : "—"; } },
    { label: "قیمت اصلی", get: (t) => { const d = activeDates(t)[0]; return faDigits(rateOf(t, d, t.primaryCurrency || "IRR", "double").toLocaleString("en-US")) + " " + (CUR_LABEL[t.primaryCurrency || "IRR"] || ""); } },
    { label: "قیمت ارز دوم", get: (t) => t.secondaryCurrency ? faDigits(rateOf(t, activeDates(t)[0], t.secondaryCurrency, "double").toLocaleString("en-US")) + " " + (CUR_LABEL[t.secondaryCurrency] || "") : "—" },
    { label: "ظرفیت باقی", get: (t) => tourMinRemaining(t) > 0 ? `${faDigits(tourMinRemaining(t))} نفر` : "—" },
    { label: "تخفیف", get: (t) => tourDiscountPct(t) > 0 ? `٪${faDigits(tourDiscountPct(t))}` : "—" },
    { label: "کابین/کوپه", get: (t) => (t.cabinCategories || []).length ? faDigits((t.cabinCategories || []).length) : "—" },
    { label: "خدمات شامل", get: (t) => faDigits((t.services || []).filter((s) => s.isIncluded).length) },
  ];

  return (
    <AnimatePresence>
      {open && tours.length > 0 && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
            className="fixed inset-0 z-[950] bg-black/50 backdrop-blur-sm" />
          <motion.div ref={trapRef} initial={{ opacity: 0, y: 30, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.98 }}
            role="dialog" aria-modal="true" aria-label="مقایسه تورها"
            className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] top-[max(0.5rem,env(safe-area-inset-top))] z-[960] flex flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:inset-x-4 sm:bottom-[6vh] sm:top-[6vh] md:inset-x-auto md:left-1/2 md:w-[860px] md:-translate-x-1/2">
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3 sm:px-5 sm:py-4">
              <h3 className="text-[15px] font-extrabold text-text-strong sm:text-base">مقایسه تورها</h3>
              <ModalCloseButton onClick={onClose} />
            </div>
            <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
              <table className="w-full text-right text-[12px]">
                <thead>
                  <tr>
                    <th className="sticky right-0 z-10 min-w-[92px] bg-bg-sec p-2.5 font-bold text-text-muted sm:min-w-[120px] sm:p-3">ویژگی</th>
                    {tours.map((t) => (
                      <th key={t.id} className="min-w-[150px] bg-bg-sec p-2.5 align-top sm:min-w-[180px] sm:p-3">
                        <div className="line-clamp-2 font-extrabold text-text-strong">{t.title}</div>
                        <TourCta variant="danger" size="xs" onClick={() => onRemove(t.id)} className="mt-1.5">حذف</TourCta>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className="border-t border-border/70">
                      <td className="sticky right-0 z-10 bg-white p-2.5 font-bold text-text-muted sm:p-3">{r.label}</td>
                      {tours.map((t) => <td key={t.id} className="p-2.5 font-bold tabular-nums text-text-strong sm:p-3">{r.get(t)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
