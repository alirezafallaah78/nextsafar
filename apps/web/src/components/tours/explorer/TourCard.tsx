"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Plane, Hotel, Bus, Ship, Train, Scale, Eye, Clock, MapPin, Users, BadgePercent, CalendarDays, ChevronLeft, Backpack } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { extractTourImages, minTourPrice, minTourSecondaryPrice, nextTourDate, tourNights, tourHasFlight, tourHasHotel, tourHasTransfer, tourMinRemaining, tourDiscountPct, TOUR_KIND_LABEL } from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import { CUR_LABEL, countdown, jalali, routeStops, type KindKey } from "./theme";
import TourFavoriteButton from "../ui/TourFavoriteButton";
import { TourCta, TourIconButton } from "../ui/buttons";

const KIND_ICON: Record<string, typeof Ship> = { CRUISE: Ship, TRAIN: Train, COMBINED: MapPin, SINGLE: Backpack };
const IMG_SIZES = "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw";

export function metaOf(t: ApiTour) {
  return {
    images: extractTourImages(t.images),
    price: minTourPrice(t),
    sec: minTourSecondaryPrice(t),
    next: nextTourDate(t),
    kind: (t.tourKind || "SINGLE") as KindKey,
    pct: tourDiscountPct(t),
    rem: tourMinRemaining(t),
    stops: routeStops(t),
  };
}

function Capacity({ rem }: { rem: number }) {
  if (rem <= 0) return null;
  const pct = Math.max(6, Math.min(100, (rem / 20) * 100));
  const hot = rem <= 5;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-black/10">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: hot ? "#ef4444" : "var(--ex-b)" }} />
      </div>
      <span className={`inline-flex shrink-0 items-center gap-1 text-[12px] font-bold ${hot ? "text-danger" : "text-text-muted"}`}>
        <Users className="h-3 w-3" />{faDigits(rem)} نفر
      </span>
    </div>
  );
}

function Feats({ t }: { t: ApiTour }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-text-muted">
      {tourHasFlight(t) && <Plane className="h-3.5 w-3.5" />}
      {tourHasHotel(t) && <Hotel className="h-3.5 w-3.5" />}
      {tourHasTransfer(t) && <Bus className="h-3.5 w-3.5" />}
    </span>
  );
}

function Price({ t, big }: { t: ApiTour; big?: boolean }) {
  const { price, sec } = metaOf(t);
  const pl = CUR_LABEL[t.primaryCurrency || "IRR"] || "تومان";
  const sl = CUR_LABEL[t.secondaryCurrency || ""] || "";
  if (price <= 0) return <span className="text-[12px] text-text-muted">استعلام قیمت</span>;
  return (
    <div className="min-w-0">
      <div className={`truncate font-black tabular-nums ${big ? "text-lg sm:text-xl" : "text-[15px] sm:text-base"}`} style={{ color: "var(--ex-a)" }}>
        {faDigits(price.toLocaleString("en-US"))} <span className="text-[12px] font-bold text-text-muted">{pl}</span>
      </div>
      {sec > 0 && <div className="truncate text-[12px] text-text-muted">≈ {faDigits(sec.toLocaleString("en-US"))} {sl}</div>}
    </div>
  );
}

interface CardProps { t: ApiTour; now: number; fav: boolean; onFav: () => void; cmp: boolean; onCmp: () => void; onQuick: () => void; i: number }

export function TourGridCard({ t, now, fav, onFav, cmp, onCmp, onQuick, i }: CardProps) {
  const m = metaOf(t);
  const [img, setImg] = useState(0);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!hover || m.images.length < 2) return;
    const id = setInterval(() => setImg((v) => (v + 1) % m.images.length), 1400);
    return () => clearInterval(id);
  }, [hover, m.images.length]);
  const cd = m.next ? countdown(now, m.next.startDate) : null;
  const Icon = KIND_ICON[m.kind] || Backpack;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay: (i % 6) * 0.05 }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setImg(0); }}
      className="group relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-white shadow-card transition-shadow duration-500 hover:shadow-card-hover sm:rounded-lg"
    >
      <div className="relative h-[180px] overflow-hidden bg-bg-sec sm:h-[150px] xl:h-[165px]">
        {m.images.length ? m.images.map((src, k) => (
          <Image key={k} src={src} alt={t.title} fill unoptimized sizes={IMG_SIZES}
            className={`object-cover transition-all duration-700 ${k === img ? "opacity-100 scale-100" : "opacity-0 scale-105"} group-hover:scale-[1.04]`} />
        )) : <div className="absolute inset-0 grid place-items-center" style={{ background: "var(--ex-a)" }}><Icon className="h-10 w-10 text-white/60" /></div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

        <span className="absolute right-2.5 top-2.5 inline-flex max-w-[58%] items-center gap-1 truncate rounded-full px-2.5 py-1 text-[12px] font-black text-white" style={{ background: "color-mix(in srgb, var(--ex-a) 82%, transparent)" }}>
          <Icon className="h-3 w-3 shrink-0" /><span className="truncate">{TOUR_KIND_LABEL[m.kind]}</span>
        </span>

        {m.pct > 0 && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-danger px-2.5 py-1 text-[12px] font-black text-white shadow">
            <BadgePercent className="h-3 w-3" />٪{faDigits(m.pct)}
          </span>
        )}

        <div className="absolute left-2.5 flex gap-1.5" style={{ top: m.pct > 0 ? "3.25rem" : "0.625rem" }}>
          <TourFavoriteButton active={fav} onToggle={onFav} id={t.id} />
          <TourIconButton label="مقایسه" active={cmp} onClick={onCmp} surface><Scale className="h-4 w-4" /></TourIconButton>
        </div>

        {m.images.length > 1 && (
          <div className="absolute bottom-2.5 left-2.5 flex gap-1">
            {m.images.slice(0, 5).map((_, k) => (
              <button key={k} onClick={() => setImg(k)} aria-label={`تصویر ${k + 1}`}
                className={`h-2.5 rounded-full transition-all ${k === img ? "w-5 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"}`} />
            ))}
          </div>
        )}

        <div className="absolute bottom-2.5 right-2.5 max-w-[62%] text-white">
          <div className="inline-flex max-w-full items-center gap-1 text-[12px] opacity-85">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{m.stops.slice(0, 3).join(" ← ") || t.destination?.name}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-3.5">
        <h3 className="line-clamp-2 text-[13px] font-extrabold leading-snug text-text-strong transition-colors group-hover:text-[color:var(--ex-a)] sm:text-sm">{t.title}</h3>

        <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-text-muted">
          {tourNights(t) > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-bg-sec px-2 py-1"><Clock className="h-3 w-3" />{faDigits(tourNights(t))} شب</span>}
          {t.vehicle && <span className="max-w-[120px] truncate rounded-md bg-bg-sec px-2 py-1">{t.vehicle.name}</span>}
          <Feats t={t} />
        </div>

        {m.next && (
          <div className="flex flex-wrap items-center justify-between gap-1 text-[12px]">
            <span className="inline-flex items-center gap-1 text-text-muted"><CalendarDays className="h-3 w-3" />{jalali(m.next.startDate)}</span>
            {cd && <span className="rounded-md px-2 py-0.5 font-black tabular-nums text-white" style={{ background: "var(--ex-a)" }}>{faDigits(cd.d)} روز و {faDigits(cd.h)} ساعت</span>}
          </div>
        )}

        <Capacity rem={m.rem} />

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-border/70 pt-3">
          <Price t={t} />
          <div className="flex shrink-0 items-center gap-1.5">
            <TourIconButton label="مشاهده سریع" onClick={onQuick} size="xs"><Eye className="h-4 w-4" /></TourIconButton>
            <TourCta href={`/tours/${t.slug}`} size="sm">مشاهده<ChevronLeft className="h-3 w-3" /></TourCta>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function TourBoardRow({ t, now, fav, onFav, cmp, onCmp, onQuick, i }: CardProps) {
  const m = metaOf(t);
  const cd = m.next ? countdown(now, m.next.startDate) : null;
  const Icon = KIND_ICON[m.kind] || Backpack;
  return (
    <motion.div initial={{ opacity: 0, x: 12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.3, delay: (i % 8) * 0.03 }}
      className="group flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-white p-3 transition hover:border-[color:var(--ex-b)] hover:shadow-md md:grid md:grid-cols-[104px_minmax(0,1fr)_140px_72px_130px_auto] md:items-center md:gap-3 md:px-4 md:py-3">

      <span className="inline-flex w-fit items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-black text-white" style={{ background: "var(--ex-a)" }}>
        <Icon className="h-3 w-3 shrink-0" />{TOUR_KIND_LABEL[m.kind]}
      </span>

      <div className="min-w-0">
        <div className="truncate text-[13px] font-extrabold text-text-strong transition group-hover:text-[color:var(--ex-a)] sm:text-sm">{t.title}</div>
        <div className="inline-flex max-w-full items-center gap-1 text-[12px] text-text-muted">
          <MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{m.stops.join(" ← ") || t.destination?.name}</span>
        </div>
      </div>

      <div className="hidden text-[12px] md:block">
        <div className="font-bold tabular-nums text-text-strong">{m.next ? jalali(m.next.startDate) : "—"}</div>
        {cd && <div className="tabular-nums" style={{ color: "var(--ex-a)" }}>{faDigits(cd.d)} روز و {faDigits(cd.h)} ساعت</div>}
      </div>
      <div className="hidden text-[12px] tabular-nums text-text-muted md:block">{tourNights(t) > 0 ? `${faDigits(tourNights(t))} شب` : "—"}</div>
      <div className="hidden md:block"><Capacity rem={m.rem} /></div>

      <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-text-muted md:hidden">
        <span className="inline-flex items-center gap-1 rounded-md bg-bg-sec px-2 py-0.5"><CalendarDays className="h-3 w-3" />{m.next ? jalali(m.next.startDate) : "—"}</span>
        {tourNights(t) > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-bg-sec px-2 py-0.5"><Clock className="h-3 w-3" />{faDigits(tourNights(t))} شب</span>}
        {m.rem > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-bg-sec px-2 py-0.5"><Users className="h-3 w-3" />{faDigits(m.rem)} نفر</span>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 md:flex-nowrap md:justify-end">
        <Price t={t} />
        <div className="flex shrink-0 items-center gap-1.5">
          <TourFavoriteButton active={fav} onToggle={onFav} id={t.id} className="!rounded-lg" />
          <TourIconButton label="مقایسه" active={cmp} onClick={onCmp} size="xs" className="!rounded-lg"><Scale className="h-3.5 w-3.5" /></TourIconButton>
          <TourIconButton label="مشاهده سریع" onClick={onQuick} size="xs" className="!rounded-lg"><Eye className="h-3.5 w-3.5" /></TourIconButton>
          <TourCta href={`/tours/${t.slug}`} size="xs" ariaLabel="صفحه تور" className="!w-8 !px-0"><ChevronLeft className="h-3.5 w-3.5" /></TourCta>
        </div>
      </div>
    </motion.div>
  );
}
