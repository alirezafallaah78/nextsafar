"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { MapPin, Scale, Eye, CalendarDays, ChevronLeft, Backpack, Ship, Train } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { extractTourImages, nextTourDate, tourDiscountPct, TOUR_KIND_LABEL } from "@/lib/api/tours";
import { tourDisplayPrice, tourOriginalPrice, minRateForCurrency } from "@/lib/pricing/tour-rates";
import { useTourMoney } from "@/components/tours/use-tour-money";
import type { ApiTour } from "@/types/tour";
import { CUR_LABEL, CUR_SYMBOL, countdown, jalali, routeStops, type KindKey } from "./theme";
import FavoriteButton from "@/components/shared/common/FavoriteButton";
import { useFavorites } from "@/lib/favorites";
import { TourCta, TourIconButton } from "../ui/buttons";

const KIND_ICON: Record<string, typeof Backpack> = { CRUISE: Ship, TRAIN: Train, COMBINED: MapPin, SINGLE: Backpack };
const IMG_SIZES = "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw";

function metaOf(t: ApiTour, now: number) {
  const secondary = (t.secondaryCurrency as string | null) ?? null;
  const kind = (t.tourKind || "SINGLE") as KindKey;

  return {
    images: extractTourImages(t.images),
    price: tourDisplayPrice(t, now),
    original: tourOriginalPrice(t, now),
    sec: secondary ? minRateForCurrency(t, secondary, now) : 0,
    secondary,
    next: nextTourDate(t, now),
    kind,
    pct: tourDiscountPct(t),
    stops: routeStops(t),
    nights: t.durationNights ?? 0,
  };
}

function fmtSec(amount: number, cur: string | null): string {
  if (!cur) return "";
  const num = faDigits(amount.toLocaleString("en-US"));
  const sym = CUR_SYMBOL[cur];
  if (!sym) return `${num} ${CUR_LABEL[cur] || cur}`;
  if (/^[A-Z]{2,3}$/.test(sym)) return `${num} ${sym}`;
  return `${sym}${num}`;
}

interface CardProps { t: ApiTour; now?: number; fav?: boolean; onFav?: () => void; cmp?: boolean; onCmp?: () => void; onQuick?: () => void; i?: number; className?: string }

/* ═══════════════════════════════════════════════
   کارت گرید — تمیز و مرتب
   ═══════════════════════════════════════════════ */
export function TourGridCard({ t, now: nowProp, fav, onFav, cmp, onCmp, onQuick, i = 0, className = "" }: CardProps) {
  const now = nowProp ?? Date.now();
  const { has, toggle } = useFavorites();
  const favKey = `tour-${t.id}`;
  const isFav = fav ?? has(favKey);
  const handleFav = onFav ?? (() => toggle(favKey, { source: "tour", title: t.title, image: extractTourImages(t.images)[0] ?? null, url: `/tours/${t.slug}` }));
  const m = metaOf(t, now);
  const [img, setImg] = useState(0);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (!hover || m.images.length < 2) return;
    const id = setInterval(() => setImg((v) => (v + 1) % m.images.length), 1400);
    return () => clearInterval(id);
  }, [hover, m.images.length]);

  const cd = m.next ? countdown(now, m.next.startDate) : null;
  const Icon = KIND_ICON[m.kind] || Backpack;
  const currencyLabel = CUR_LABEL[t.primaryCurrency || "IRR"] || "تومان";
  const tm = useTourMoney();
  const priceM = tm(m.price, t.primaryCurrency);
  const origM = tm(m.original, t.primaryCurrency);

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay: (i % 6) * 0.05 }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setImg(0); }}
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white shadow-card transition-shadow duration-500 hover:shadow-card-hover ${className}`}
    >
      {/* ───── تصویر ───── */}
      <div className="relative h-[200px] overflow-hidden bg-bg-sec sm:h-[180px] xl:h-[195px]">
        {m.images.length ? m.images.map((src, k) => (
          <Image key={k} src={src} alt={t.title} fill unoptimized sizes={IMG_SIZES}
            className={`object-cover transition-all duration-700 ${k === img ? "opacity-100 scale-100" : "opacity-0 scale-105"} group-hover:scale-[1.04]`} />
        )) : <div className="absolute inset-0 grid place-items-center" style={{ background: "var(--ex-a, var(--color-primary))" }}><Icon className="h-10 w-10 text-white/60" /></div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

        {/* badge نوع تور */}
        <span className="absolute right-2.5 top-2.5 inline-flex max-w-[58%] items-center gap-1 truncate rounded-full px-2.5 py-1 text-[12px] font-black text-white" style={{ background: "color-mix(in srgb, var(--ex-a, var(--color-primary)) 82%, transparent)" }}>
          <Icon className="h-3 w-3 shrink-0" /><span className="truncate">{TOUR_KIND_LABEL[m.kind]}</span>
        </span>

        {/* badge تخفیف */}
        {m.pct > 0 && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-danger px-2.5 py-1 text-[12px] font-black text-white shadow">
            ٪{faDigits(m.pct)}
          </span>
        )}

        {/* علاقه‌مندی + مقایسه */}
        <div className="absolute left-2.5 flex gap-1.5" style={{ top: m.pct > 0 ? "3.25rem" : "0.625rem" }}>
          <FavoriteButton active={isFav} onToggle={handleFav} />
          {onCmp && <TourIconButton label="مقایسه" active={cmp} onClick={onCmp} surface><Scale className="h-4 w-4" /></TourIconButton>}
        </div>

        {/* نقطه‌های عکس */}
        {m.images.length > 1 && (
          <div className="absolute bottom-2.5 left-2.5 flex gap-1">
            {m.images.slice(0, 5).map((_, k) => (
              <button key={k} onClick={() => setImg(k)} aria-label={`تصویر ${k + 1}`}
                className={`h-2.5 rounded-full transition-all ${k === img ? "w-5 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"}`} />
            ))}
          </div>
        )}

        {/* مقصد پایین راست */}
        <div className="absolute bottom-2.5 right-2.5 max-w-[62%] text-white">
          <div className="inline-flex max-w-full items-center gap-1 text-[12px] opacity-90">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{m.stops.slice(0, 3).join(" ← ") || t.destination?.name}</span>
          </div>
        </div>
      </div>

      {/* ───── بدنه ───── */}
      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-3.5">
        <h3 className="line-clamp-2 text-[13px] font-extrabold leading-snug text-text-strong transition-colors group-hover:text-[color:var(--ex-a, var(--color-primary))] sm:text-sm">
          {t.title}
        </h3>

        {/* ردیف اطلاعات مهم: تعداد شب + تاریخ حرکت (برجسته) + شمارش معکوس */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 justify-between">
            <span className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-bold text-[13px] text-white" style={{ background: "var(--ex-a, var(--color-primary))" }}>
              {m.nights > 0 ? `${faDigits(m.nights)} شب` : "تور یک‌روزه"}
            </span>
            {m.next && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-sec px-2.5 py-1.5 text-[13px] text-text-strong">
                <CalendarDays className="h-3.5 w-3.5" style={{ color: "var(--ex-a, var(--color-primary))" }} />
                {jalali(m.next.startDate)}
              </span>
            )}
          </div>

          {cd && (
            <div className="rounded-md bg-bg-sec px-2 py-1 text-center text-[11px] font-bold text-text-strong">
              شروع تا {faDigits(cd.d)} روز و {faDigits(cd.h)} ساعت دیگر
            </div>
          )}
        </div>

        {/* خط جداکننده + قیمت و CTA */}
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-border/70 pt-3">
          <div className="min-w-0">
            {m.price > 0 ? (
              <>
                <div className="flex flex-wrap items-baseline gap-x-1.5">
                  <span className="text-[16px] font-black tabular-nums" style={{ color: "var(--ex-a, var(--color-primary))" }}>
                    {faDigits(priceM.amount.toLocaleString("en-US"))}
                  </span>
                  {m.pct > 0 && m.original > m.price && (
                    <span className="text-[12px] font-bold tabular-nums text-text-subtle line-through">
                      {faDigits(origM.amount.toLocaleString("en-US"))}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 text-[12px] font-bold text-text-muted">
                  <span>{priceM.label} <span className="text-text-subtle">/ نفر</span></span>
                  {m.sec > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1 w-1 rounded-full bg-border" />
                      + {fmtSec(m.sec, m.secondary)}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <span className="text-[12px] text-text-muted">استعلام قیمت</span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {onQuick && <TourIconButton label="مشاهده سریع" onClick={onQuick} size="xs"><Eye className="h-4 w-4" /></TourIconButton>}
            <TourCta href={`/tours/${t.slug}`} size="sm">مشاهده<ChevronLeft className="h-3 w-3" /></TourCta>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

/* ═══════════════════════════════════════════════
   کارت لیست — تمیز و مرتب
   ═══════════════════════════════════════════════ */
export function TourBoardRow({ t, now: nowProp, fav, onFav, cmp, onCmp, onQuick, i = 0, className = "" }: CardProps) {
  const now = nowProp ?? Date.now();
  const { has, toggle } = useFavorites();
  const favKey = `tour-${t.id}`;
  const isFav = fav ?? has(favKey);
  const handleFav = onFav ?? (() => toggle(favKey, { source: "tour", title: t.title, image: extractTourImages(t.images)[0] ?? null, url: `/tours/${t.slug}` }));
  const m = metaOf(t, now);
  const cd = m.next ? countdown(now, m.next.startDate) : null;
  const Icon = KIND_ICON[m.kind] || Backpack;
  const currencyLabel = CUR_LABEL[t.primaryCurrency || "IRR"] || "تومان";
  const tm = useTourMoney();
  const priceM = tm(m.price, t.primaryCurrency);
  const origM = tm(m.original, t.primaryCurrency);

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
      transition={{ duration: 0.3, delay: (i % 8) * 0.03 }}
      className={`group overflow-hidden rounded-xl border border-border bg-white p-3 transition hover:border-[color:var(--ex-b, var(--color-primary-dark))] hover:shadow-md md:grid md:grid-cols-[88px_minmax(0,1fr)_auto] md:items-center md:gap-4 md:p-3 ${className}`}
    >
      {/* ───── تصویر (موبایل: بالا / دسکتاپ: چپ) ───── */}
      <div className="relative mb-3 h-[140px] overflow-hidden rounded-lg bg-bg-sec md:mb-0 md:h-[88px] md:w-[88px]">
        {m.images.length > 0 ? (
          <Image src={m.images[0]} alt={t.title} fill unoptimized sizes="100px" className="object-cover transition group-hover:scale-105" />
        ) : (
          <div className="absolute inset-0 grid place-items-center" style={{ background: "var(--ex-a, var(--color-primary))" }}><Icon className="h-8 w-8 text-white/60" /></div>
        )}
        {m.pct > 0 && (
          <span className="absolute left-1.5 top-1.5 rounded bg-danger px-1.5 py-0.5 text-[10px] font-black text-white">٪{faDigits(m.pct)}</span>
        )}
      </div>

      {/* ───── محتوا ───── */}
      <div className="min-w-0 space-y-1.5">
        <div className="flex items-start gap-2">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-black text-white" style={{ background: "var(--ex-a, var(--color-primary))" }}>
            <Icon className="h-3 w-3" />{TOUR_KIND_LABEL[m.kind]}
          </span>
          <h3 className="min-w-0 truncate text-[13px] font-extrabold text-text-strong transition group-hover:text-[color:var(--ex-a, var(--color-primary))] sm:text-[14px]">
            {t.title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex min-w-0 items-center gap-1 truncate text-[12px] text-text-muted">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{m.stops.slice(0, 3).join(" ← ") || t.destination?.name}</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[13px] font-bold text-white" style={{ background: "var(--ex-a, var(--color-primary))" }}>
            {m.nights > 0 ? `${faDigits(m.nights)} شب` : "یک‌روزه"}
          </span>
          {m.next && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-sec px-2 py-1 text-[13px] text-text-strong">
              <CalendarDays className="h-3.5 w-3.5" style={{ color: "var(--ex-a, var(--color-primary))" }} />
              {jalali(m.next.startDate)}
            </span>
          )}
        </div>

        {cd && (
          <div className="inline-block rounded-md bg-bg-sec px-2 py-0.5 text-[11px] font-bold" style={{ color: "var(--ex-a, var(--color-primary))" }}>
            شروع تا {faDigits(cd.d)} روز و {faDigits(cd.h)} ساعت دیگر
          </div>
        )}
      </div>

      {/* ───── قیمت و اکشن‌ها ───── */}
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/70 pt-3 md:mt-0 md:flex-col md:items-end md:justify-center md:border-t-0 md:pt-0">
        <div className="text-left md:text-right">
          {m.price > 0 ? (
            <>
              <div className="flex flex-wrap items-baseline gap-x-1.5 md:justify-end">
                <span className="text-[16px] font-black tabular-nums" style={{ color: "var(--ex-a, var(--color-primary))" }}>
                  {faDigits(priceM.amount.toLocaleString("en-US"))}
                </span>
                {m.pct > 0 && m.original > m.price && (
                  <span className="text-[12px] font-bold tabular-nums text-text-subtle line-through">
                    {faDigits(origM.amount.toLocaleString("en-US"))}
                  </span>
                )}
                <span className="text-[12px] font-bold text-text-muted">{priceM.label} / نفر</span>
              </div>
              {m.sec > 0 && (
                <div className="text-[14px] text-text-muted">+ {fmtSec(m.sec, m.secondary)}</div>
              )}
            </>
          ) : (
            <span className="text-[12px] text-text-muted">استعلام</span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <FavoriteButton active={isFav} onToggle={handleFav} size="sm" />
          {onCmp && <TourIconButton label="مقایسه" active={cmp} onClick={onCmp} size="xs"><Scale className="h-3.5 w-3.5" /></TourIconButton>}
          {onQuick && <TourIconButton label="مشاهده سریع" onClick={onQuick} size="xs"><Eye className="h-3.5 w-3.5" /></TourIconButton>}
          <TourCta href={`/tours/${t.slug}`} size="xs" ariaLabel="صفحه تور"><ChevronLeft className="h-3.5 w-3.5" /></TourCta>
        </div>
      </div>
    </motion.div>
  );
}
