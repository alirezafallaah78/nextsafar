"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Plane, Hotel, Bus, Ship, Train, Heart, Scale, Eye, Clock, MapPin, Users, BadgePercent, CalendarDays, ChevronLeft, Backpack } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { extractTourImages, minTourPrice, minTourSecondaryPrice, nextTourDate, tourNights, tourHasFlight, tourHasHotel, tourHasTransfer, tourMinRemaining, tourDiscountPct, TOUR_KIND_LABEL } from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import { CUR_LABEL, countdown, jalali, routeStops, type KindKey } from "./theme";

const KIND_ICON: Record<string, typeof Ship> = { CRUISE: Ship, TRAIN: Train, COMBINED: MapPin, SINGLE: Backpack };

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
      <div className="h-1.5 flex-1 rounded-full bg-black/10 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: hot ? "#ef4444" : "var(--ex-b)" }} />
      </div>
      <span className={`text-[10px] font-bold inline-flex items-center gap-1 ${hot ? "text-red-600" : "text-text-muted"}`}>
        <Users className="w-3 h-3" />{faDigits(rem)} نفر
      </span>
    </div>
  );
}

function Feats({ t }: { t: ApiTour }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-text-muted">
      {tourHasFlight(t) && <Plane className="w-3.5 h-3.5" />}
      {tourHasHotel(t) && <Hotel className="w-3.5 h-3.5" />}
      {tourHasTransfer(t) && <Bus className="w-3.5 h-3.5" />}
    </span>
  );
}

function Price({ t, big }: { t: ApiTour; big?: boolean }) {
  const { price, sec } = metaOf(t);
  const pl = CUR_LABEL[t.primaryCurrency || "IRR"] || "تومان";
  const sl = CUR_LABEL[t.secondaryCurrency || ""] || "";
  if (price <= 0) return <span className="text-xs text-text-muted">استعلام قیمت</span>;
  return (
    <div>
      <div className={`font-black tabular-nums ${big ? "text-xl" : "text-base"}`} style={{ color: "var(--ex-a)" }}>
        {faDigits(price.toLocaleString())} <span className="text-[10px] font-bold text-text-muted">{pl}</span>
      </div>
      {sec > 0 && <div className="text-[11px] text-text-muted">≈ {faDigits(sec.toLocaleString())} {sl}</div>}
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
  const wide = i === 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: (i % 6) * 0.06 }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setImg(0); }}
      className={`group relative rounded-2xl overflow-hidden border border-black/5 bg-white shadow-[0_2px_14px_rgba(10,40,50,0.06)] hover:shadow-[0_14px_40px_rgba(10,40,50,0.16)] transition-shadow duration-500 flex flex-col ${wide ? "sm:col-span-2" : ""}`}
    >
      <div className={`relative overflow-hidden bg-bg-sec ${wide ? "h-[240px]" : "h-[190px]"}`}>
        {m.images.length ? m.images.map((src, k) => (
          <Image key={k} src={src} alt={t.title} fill unoptimized sizes="(max-width:640px) 100vw, 40vw"
            className={`object-cover transition-all duration-700 ${k === img ? "opacity-100 scale-100" : "opacity-0 scale-105"} group-hover:scale-[1.04]`} />
        )) : <div className="absolute inset-0 grid place-items-center" style={{ background: `linear-gradient(135deg, var(--ex-a), var(--ex-b))` }}><Icon className="w-10 h-10 text-white/60" /></div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black text-white backdrop-blur" style={{ background: "color-mix(in srgb, var(--ex-a) 82%, transparent)" }}>
          <Icon className="w-3 h-3" />{TOUR_KIND_LABEL[m.kind]}
        </span>
        {m.pct > 0 && <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-500 text-white text-[10px] font-black shadow"><BadgePercent className="w-3 h-3" />٪{faDigits(m.pct)}</span>}
        <div className="absolute top-3 left-3 flex gap-1.5" style={{ transform: m.pct > 0 ? "translateY(28px)" : undefined }}>
          <button onClick={onFav} aria-label="ذخیره" className={`w-8 h-8 rounded-full grid place-items-center backdrop-blur transition ${fav ? "bg-red-500 text-white" : "bg-white/85 text-slate-700 hover:bg-white"}`}><Heart className={`w-4 h-4 ${fav ? "fill-current" : ""}`} /></button>
          <button onClick={onCmp} aria-label="مقایسه" className={`w-8 h-8 rounded-full grid place-items-center backdrop-blur transition ${cmp ? "text-white" : "bg-white/85 text-slate-700 hover:bg-white"}`} style={cmp ? { background: "var(--ex-b)" } : undefined}><Scale className="w-4 h-4" /></button>
        </div>
        {m.images.length > 1 && (
          <div className="absolute bottom-3 left-3 flex gap-1">
            {m.images.slice(0, 5).map((_, k) => <span key={k} className={`h-1 rounded-full transition-all ${k === img ? "w-4 bg-white" : "w-1.5 bg-white/50"}`} />)}
          </div>
        )}
        <div className="absolute bottom-3 right-3 text-white">
          <div className="text-[10px] opacity-80 inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{m.stops.slice(0, 3).join(" ← ") || t.destination?.name}</div>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-2.5 flex-1">
        <h3 className={`font-extrabold text-text-strong line-clamp-2 group-hover:text-[color:var(--ex-a)] transition-colors ${wide ? "text-lg" : "text-sm"}`}>{t.title}</h3>
        <div className="flex items-center gap-2 flex-wrap text-[11px] text-text-muted">
          {tourNights(t) > 0 && <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-bg-sec"><Clock className="w-3 h-3" />{faDigits(tourNights(t))} شب</span>}
          {t.vehicle && <span className="px-2 py-1 rounded-md bg-bg-sec truncate max-w-[150px]">{t.vehicle.name}</span>}
          <Feats t={t} />
        </div>
        {m.next && (
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 text-text-muted"><CalendarDays className="w-3 h-3" />{jalali(m.next.startDate)}</span>
            {cd && <span className="font-black tabular-nums px-2 py-0.5 rounded-md text-white" style={{ background: "var(--ex-a)" }}>{faDigits(cd.d)} روز {faDigits(String(cd.h).padStart(2, "0"))}:{faDigits(String(cd.m).padStart(2, "0"))}:{faDigits(String(cd.s).padStart(2, "0"))}</span>}
          </div>
        )}
        <Capacity rem={m.rem} />
        <div className="mt-auto pt-3 border-t border-black/5 flex items-end justify-between gap-2">
          <Price t={t} big={wide} />
          <div className="flex items-center gap-1.5">
            <button onClick={onQuick} className="w-9 h-9 rounded-lg grid place-items-center border border-black/10 text-slate-600 hover:text-white transition" onMouseEnter={(e) => (e.currentTarget.style.background = "var(--ex-a)")} onMouseLeave={(e) => (e.currentTarget.style.background = "")} aria-label="مشاهده سریع"><Eye className="w-4 h-4" /></button>
            <Link href={`/tours/${t.slug}`} className="inline-flex items-center gap-1 px-3.5 h-9 rounded-lg text-[11px] font-black text-white transition hover:opacity-90" style={{ background: "var(--ex-a)" }}>مشاهده<ChevronLeft className="w-3 h-3" /></Link>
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
    <motion.div initial={{ opacity: 0, x: 18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: (i % 8) * 0.04 }}
      className="tqx-board group grid grid-cols-[auto_1fr_auto] md:grid-cols-[110px_1fr_150px_90px_140px_auto] items-center gap-3 px-4 py-3 rounded-xl border border-black/5 bg-white hover:border-[color:var(--ex-b)] transition">
      <span className="inline-flex items-center gap-1.5 text-[10px] font-black px-2 py-1 rounded-md text-white" style={{ background: "var(--ex-a)" }}><Icon className="w-3 h-3" />{TOUR_KIND_LABEL[m.kind]}</span>
      <div className="min-w-0">
        <div className="text-sm font-extrabold text-text-strong truncate group-hover:text-[color:var(--ex-a)] transition">{t.title}</div>
        <div className="text-[10px] text-text-muted truncate inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{m.stops.join(" ← ") || t.destination?.name}</div>
      </div>
      <div className="hidden md:block text-[11px]">
        <div className="font-bold text-text-strong tabular-nums">{m.next ? jalali(m.next.startDate) : "—"}</div>
        {cd && <div className="text-[10px] tabular-nums" style={{ color: "var(--ex-a)" }}>{faDigits(cd.d)}ر {faDigits(String(cd.h).padStart(2, "0"))}:{faDigits(String(cd.m).padStart(2, "0"))}:{faDigits(String(cd.s).padStart(2, "0"))}</div>}
      </div>
      <div className="hidden md:block text-[11px] text-text-muted tabular-nums">{tourNights(t) > 0 ? `${faDigits(tourNights(t))} شب` : "—"}</div>
      <div className="hidden md:block"><Capacity rem={m.rem} /></div>
      <div className="flex items-center gap-1.5 justify-end">
        <Price t={t} />
        <button onClick={onFav} className={`w-8 h-8 rounded-md grid place-items-center border border-black/10 ${fav ? "bg-red-500 text-white border-red-500" : "text-slate-500 hover:bg-bg-sec"}`}><Heart className={`w-3.5 h-3.5 ${fav ? "fill-current" : ""}`} /></button>
        <button onClick={onCmp} className={`w-8 h-8 rounded-md grid place-items-center border border-black/10 ${cmp ? "text-white" : "text-slate-500 hover:bg-bg-sec"}`} style={cmp ? { background: "var(--ex-b)", borderColor: "var(--ex-b)" } : undefined}><Scale className="w-3.5 h-3.5" /></button>
        <button onClick={onQuick} className="w-8 h-8 rounded-md grid place-items-center border border-black/10 text-slate-500 hover:bg-bg-sec"><Eye className="w-3.5 h-3.5" /></button>
        <Link href={`/tours/${t.slug}`} className="w-8 h-8 rounded-md grid place-items-center text-white" style={{ background: "var(--ex-a)" }}><ChevronLeft className="w-3.5 h-3.5" /></Link>
      </div>
    </motion.div>
  );
}
