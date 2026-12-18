"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal, Search, LayoutGrid, Rows3, Heart, Scale, X, RotateCcw, Backpack, Undo2 } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { extractTourImages } from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import { SortSelect } from "@/components/shared/common";
import { FilterChips, MobileFilterSheet, type FilterChip } from "@/components/shared/filters";
import { KIND_THEME, CUR_LABEL, type KindKey } from "./theme";
import { TourGridCard, TourBoardRow } from "./TourCard";
import { QuickView, CompareModal } from "./QuickView";
import { ExperienceSwitcher } from "./ExperienceSwitcher";
import TourFiltersSidebar from "../sections/TourFiltersSidebar";
import {
  DEFAULT_TOUR_FILTERS, DURATION_BUCKETS, SERVICE_LABELS, TRANSPORT_LABELS, STAR_LABELS,
  AVAILABILITY_LABELS, DEPARTURE_OPTIONS, buildTourFilterOptions, matchesTour, sortTours,
  countActiveFilters, priceFilterActive, monthLabel,
  type TourFiltersState, type Availability,
} from "../filters/tour-filter-engine";

const SORTS = [
  { key: "popular", label: "محبوب‌ترین" },
  { key: "price_asc", label: "ارزان‌ترین" },
  { key: "price_desc", label: "گران‌ترین" },
  { key: "duration", label: "کوتاه‌ترین" },
  { key: "departure", label: "نزدیک‌ترین حرکت" },
  { key: "discount", label: "بیشترین تخفیف" },
  { key: "capacity", label: "بیشترین ظرفیت" },
] as const;

const PAGE = 9;
const FAV_KEY = "tqx-favs";

export default function ToursExplorer({ tours }: { tours: ApiTour[] }) {
  const [kind, setKind] = useState<KindKey>("ALL");
  const [filters, setFilters] = useState<TourFiltersState>(DEFAULT_TOUR_FILTERS);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("popular");
  const [view, setView] = useState<"grid" | "board">("grid");
  const [savedOnly, setSavedOnly] = useState(false);
  const [favs, setFavs] = useState<string[]>([]);
  const [cmp, setCmp] = useState<string[]>([]);
  const [quick, setQuick] = useState<ApiTour | null>(null);
  const [showCmp, setShowCmp] = useState(false);
  const [visible, setVisible] = useState(PAGE);
  const [now] = useState(() => Date.now());
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [mobile, setMobile] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { try { const raw = localStorage.getItem(FAV_KEY); if (raw) setFavs(JSON.parse(raw)); } catch { /* noop */ } }, []);
  useEffect(() => { try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch { /* noop */ } }, [favs]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 4200); return () => clearTimeout(id); }, [toast]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "Escape") { setQuick(null); setShowCmp(false); setMobile(false); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const th = KIND_THEME[kind];

  const counts = useMemo(() => {
    const c: Record<KindKey, number> = { ALL: tours.length, SINGLE: 0, COMBINED: 0, CRUISE: 0, TRAIN: 0 };
    tours.forEach((t) => { const k = (t.tourKind || "SINGLE") as KindKey; if (c[k] != null) c[k]++; });
    return c;
  }, [tours]);

  const kindTours = useMemo(
    () => tours.filter((t) => kind === "ALL" || (t.tourKind || "SINGLE") === kind),
    [tours, kind],
  );

  const options = useMemo(() => buildTourFilterOptions(kindTours, now), [kindTours, now]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const ctx = { now, currency: options.currency, bounds: options.bounds };
    const list = kindTours.filter((t) => {
      if (query && !`${t.title} ${t.destination?.name ?? ""} ${t.category?.name ?? ""}`.toLowerCase().includes(query)) return false;
      if (savedOnly && !favs.includes(t.id)) return false;
      return matchesTour(t, filters, ctx);
    });
    return sortTours(list, sort, now);
  }, [kindTours, q, savedOnly, favs, filters, sort, now, options.currency, options.bounds]);

  useEffect(() => { setVisible(PAGE); }, [kind, q, filters, sort, savedOnly]);

  const patch = useCallback((p: Partial<TourFiltersState>) => setFilters((f) => ({ ...f, ...p })), []);

  const changeKind = useCallback((k: KindKey) => {
    setKind(k);
    setFilters(DEFAULT_TOUR_FILTERS);
  }, []);

  const toggleFav = useCallback((t: ApiTour) => {
    setFavs((prev) => {
      if (prev.includes(t.id)) {
        setToast({ msg: "از ذخیره‌شده‌ها حذف شد", undo: () => setFavs((p) => [...p, t.id]) });
        return prev.filter((x) => x !== t.id);
      }
      setToast({ msg: "در لیست ذخیره‌شده‌ها قرار گرفت" });
      return [...prev, t.id];
    });
  }, []);

  const toggleCmp = useCallback((t: ApiTour) => {
    setCmp((prev) => {
      if (prev.includes(t.id)) return prev.filter((x) => x !== t.id);
      if (prev.length >= 3) { setToast({ msg: "حداکثر ۳ تور قابل مقایسه است" }); return prev; }
      return [...prev, t.id];
    });
  }, []);

  const clearAll = useCallback(() => { setQ(""); setFilters(DEFAULT_TOUR_FILTERS); setSavedOnly(false); }, []);

  const activeCount = countActiveFilters(filters, options.bounds);
  const priceOn = priceFilterActive(filters, options.bounds);

  const chips: FilterChip[] = [
    ...(q ? [{ key: "q", label: `جستجو: ${q}`, onRemove: () => setQ("") }] : []),
    ...(savedOnly ? [{ key: "saved", label: "ذخیره‌شده‌ها", onRemove: () => setSavedOnly(false) }] : []),
    ...filters.destinations.map((id) => ({
      key: `dest-${id}`,
      label: options.destinations.find((o) => o.id === id)?.label ?? "مقصد",
      onRemove: () => patch({ destinations: filters.destinations.filter((x) => x !== id) }),
    })),
    ...filters.months.map((id) => ({
      key: `month-${id}`, label: monthLabel(id),
      onRemove: () => patch({ months: filters.months.filter((x) => x !== id) }),
    })),
    ...filters.durations.map((id) => ({
      key: `dur-${id}`,
      label: DURATION_BUCKETS.find((b) => b.id === id)?.label ?? id,
      onRemove: () => patch({ durations: filters.durations.filter((x) => x !== id) }),
    })),
    ...filters.services.map((id) => ({
      key: `srv-${id}`, label: SERVICE_LABELS[id] ?? id,
      onRemove: () => patch({ services: filters.services.filter((x) => x !== id) }),
    })),
    ...filters.transports.map((id) => ({
      key: `trn-${id}`, label: TRANSPORT_LABELS[id] ?? id,
      onRemove: () => patch({ transports: filters.transports.filter((x) => x !== id) }),
    })),
    ...filters.hotelStars.map((id) => ({
      key: `star-${id}`, label: STAR_LABELS[id] ?? id,
      onRemove: () => patch({ hotelStars: filters.hotelStars.filter((x) => x !== id) }),
    })),
    ...filters.categories.map((id) => ({
      key: `cat-${id}`,
      label: options.categories.find((o) => o.id === id)?.label ?? "دسته",
      onRemove: () => patch({ categories: filters.categories.filter((x) => x !== id) }),
    })),
    ...(filters.availability !== "any" ? [{
      key: "avail", label: AVAILABILITY_LABELS[filters.availability as Availability],
      onRemove: () => patch({ availability: "any" }),
    }] : []),
    ...(filters.departure !== "any" ? [{
      key: "dep",
      label: DEPARTURE_OPTIONS.find((d) => d.value === filters.departure)?.label ?? "حرکت",
      onRemove: () => patch({ departure: "any" }),
    }] : []),
    ...(filters.discountedOnly ? [{ key: "disc", label: "تخفیف‌دار", onRemove: () => patch({ discountedOnly: false }) }] : []),
    ...(priceOn ? [{
      key: "price",
      label: `${faDigits(filters.priceRange[0].toLocaleString("en-US"))} – ${faDigits(filters.priceRange[1].toLocaleString("en-US"))} ${CUR_LABEL[options.currency] ?? options.currency}`,
      onRemove: () => patch({ priceRange: [0, 0] }),
    }] : []),
  ];

  const shown = filtered.slice(0, visible);
  const cmpTours = cmp.map((id) => tours.find((t) => t.id === id)).filter(Boolean) as ApiTour[];

  const sidebar = (
    <TourFiltersSidebar
      filters={filters}
      onChange={setFilters}
      options={options}
      filteredCount={filtered.length}
    />
  );

  return (
    <div className="tqx relative" style={{ ["--ex-a" as string]: th.a, ["--ex-b" as string]: th.b, ["--ex-c" as string]: th.c } as React.CSSProperties}>
      <ExperienceSwitcher kind={kind} setKind={changeKind} counts={counts} />

      <div className="flex items-start gap-6">
        <aside className="sticky top-24 hidden max-h-[calc(100vh-130px)] w-[290px] shrink-0 overflow-y-auto lg:block">
          {sidebar}
        </aside>

        <div className="min-w-0 flex-1">
          <div className="sticky top-16 z-30 mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-white px-3 py-2.5 shadow-card">
            <div className="relative min-w-[180px] flex-1">
              <input
                ref={searchRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجوی تور یا مقصد…  ( / )"
                className="h-10 w-full rounded-lg border border-border bg-white pe-3 ps-9 text-[12px] outline-none transition focus:border-primary"
              />
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            </div>
            <span className="whitespace-nowrap text-[12px] text-text-muted">
              <strong className="text-text-strong">{faDigits(filtered.length)}</strong> تور
            </span>
            <button onClick={() => setMobile(true)} className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 text-[12px] font-bold lg:hidden">
              <SlidersHorizontal className="h-4 w-4" />فیلتر
              {activeCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[12px] text-white">{faDigits(activeCount)}</span>}
            </button>
            <button
              onClick={() => setSavedOnly((v) => !v)}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[12px] font-bold transition ${savedOnly ? "border-transparent bg-primary text-white" : "border-border text-text-strong hover:bg-bg-sec"}`}
            >
              <Heart className={`h-4 w-4 ${savedOnly ? "fill-current" : ""}`} />{faDigits(favs.length)}
            </button>
            <SortSelect value={sort} onChange={setSort} options={SORTS} />
            <div className="inline-flex h-10 rounded-lg border border-border bg-bg-sec p-0.5">
              {(["grid", "board"] as const).map((v) => {
                const I = v === "grid" ? LayoutGrid : Rows3;
                return (
                  <button key={v} onClick={() => setView(v)} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 text-[12px] font-bold transition ${view === v ? "bg-white text-text-strong shadow-sm" : "text-text-muted"}`}>
                    <I className="h-4 w-4" /><span className="hidden sm:inline">{v === "grid" ? "کارت" : "تابلو"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <FilterChips chips={chips} className="mb-4" />

          {shown.length === 0 ? (
            <div className="rounded-lg border border-border bg-white p-14 text-center">
              <Backpack className="mx-auto mb-3 h-12 w-12 text-text-subtle" />
              <p className="mb-1 text-sm font-extrabold text-text-strong">توری با این فیلترها پیدا نشد</p>
              <p className="mb-5 text-[12px] text-text-muted">محدوده قیمت، ماه حرکت یا خدمات را بازتر کنید.</p>
              <button onClick={clearAll} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-[12px] font-black text-white">
                <RotateCcw className="h-3.5 w-3.5" />پاک کردن همه فیلترها
              </button>
            </div>
          ) : view === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((t, i) => (
                <TourGridCard key={t.id} t={t} i={i} now={now} fav={favs.includes(t.id)} onFav={() => toggleFav(t)} cmp={cmp.includes(t.id)} onCmp={() => toggleCmp(t)} onQuick={() => setQuick(t)} />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {shown.map((t, i) => (
                <TourBoardRow key={t.id} t={t} i={i} now={now} fav={favs.includes(t.id)} onFav={() => toggleFav(t)} cmp={cmp.includes(t.id)} onCmp={() => toggleCmp(t)} onQuick={() => setQuick(t)} />
              ))}
            </div>
          )}

          {visible < filtered.length && (
            <div className="mt-8 text-center">
              <button onClick={() => setVisible((v) => v + PAGE)} className="cursor-pointer rounded-lg border border-border bg-white px-6 py-3 text-sm font-bold text-text-strong transition hover:shadow-md">
                نمایش بیشتر ({faDigits(filtered.length - visible)} مورد دیگر)
              </button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {cmpTours.length > 0 && (
          <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }}
            className="fixed bottom-4 left-1/2 z-[900] flex -translate-x-1/2 items-center gap-3 rounded-lg border border-border bg-white px-4 py-3 shadow-2xl">
            <Scale className="h-4 w-4 text-primary" />
            <div className="flex -space-x-2">
              {cmpTours.map((t) => {
                const im = extractTourImages(t.images)[0];
                return (
                  <div key={t.id} className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white bg-bg-sec">
                    {im ? <Image src={im} alt={t.title} fill unoptimized sizes="36px" className="object-cover" /> : null}
                  </div>
                );
              })}
            </div>
            <span className="text-[12px] font-bold text-text-strong">{faDigits(cmpTours.length)} تور انتخاب شد</span>
            <button onClick={() => setShowCmp(true)} className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-[12px] font-black text-white">مقایسه</button>
            <button onClick={() => setCmp([])} className="grid h-8 w-8 cursor-pointer place-items-center rounded-md text-slate-500 hover:bg-bg-sec"><X className="h-4 w-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            className="fixed bottom-4 right-4 z-[990] flex items-center gap-3 rounded-lg bg-slate-900 px-4 py-3 text-[12px] font-bold text-white shadow-2xl">
            {toast.msg}
            {toast.undo && (
              <button onClick={() => { toast.undo?.(); setToast(null); }} className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/15 px-2 py-1 hover:bg-white/25">
                <Undo2 className="h-3 w-3" />بازگردانی
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <QuickView tour={quick} onClose={() => setQuick(null)} />
      {showCmp && <CompareModal tours={cmpTours} onClose={() => setShowCmp(false)} onRemove={(id) => setCmp((p) => p.filter((x) => x !== id))} />}

      <MobileFilterSheet open={mobile} onClose={() => setMobile(false)} resultCount={filtered.length} resultLabel="نمایش نتایج">
        <TourFiltersSidebar filters={filters} onChange={setFilters} options={options} filteredCount={filtered.length} compact />
      </MobileFilterSheet>
    </div>
  );
}
