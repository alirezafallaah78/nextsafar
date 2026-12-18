#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""NextSafar — Phase 4: tours page cleanup (rails removal + shared filters + no color effects)."""
import pathlib, re, sys
ROOT = pathlib.Path.cwd()
if not (ROOT/"apps/web/src/components/tours/explorer").is_dir():
    sys.exit("❌ از ریشه‌ی ریپو اجرا کن")
def ok(m): print("  ✅", m)
def skip(m): print("  ⏭️ ", m)
def write(p, s):
    f = ROOT/p; f.parent.mkdir(parents=True, exist_ok=True)
    if f.exists() and f.read_text(encoding="utf-8") == s: skip(p+" (بدون تغییر)"); return
    f.write_text(s, encoding="utf-8"); ok(p)
def patch(p, old, new, required=True):
    f = ROOT/p
    if not f.exists(): print("  ⚠️  نیست:", p); return
    s = f.read_text(encoding="utf-8")
    if old in s: f.write_text(s.replace(old,new), encoding="utf-8"); ok(p)
    elif new and new in s: skip(p+" (قبلاً اعمال شده)")
    else: print(("  ⚠️ " if required else "  ⏭️ ")+p+" — الگو پیدا نشد")
def rex(p, pattern, repl, required=True):
    f = ROOT/p
    if not f.exists(): print("  ⚠️  نیست:", p); return
    s = f.read_text(encoding="utf-8"); s2 = re.sub(pattern, repl, s)
    if s2 != s: f.write_text(s2, encoding="utf-8"); ok(p)
    else: print(("  ⚠️ " if required else "  ⏭️ ")+p+" — regex مچ نشد")

# ═════════ ۱) ExperienceSwitcher مستقل (بدون گرادیان) ═════════
write("apps/web/src/components/tours/explorer/ExperienceSwitcher.tsx", r"""'use client';
import { Ship, Train, MapPin, Backpack, Layers } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { KIND_THEME, type KindKey } from "./theme";

const KIND_ICON: Record<KindKey, typeof Ship> = {
  ALL: Layers, SINGLE: Backpack, COMBINED: MapPin, CRUISE: Ship, TRAIN: Train,
};

/** سوییچ نوع تور — بدون گرادیان و افکت رنگ */
export function ExperienceSwitcher({ kind, setKind, counts }: {
  kind: KindKey; setKind: (k: KindKey) => void; counts: Record<KindKey, number>;
}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
      {(Object.keys(KIND_THEME) as KindKey[]).map((k) => {
        const th = KIND_THEME[k]; const I = KIND_ICON[k]; const active = kind === k;
        return (
          <button key={k} onClick={() => setKind(k)}
            className={`rounded-lg p-4 text-right border transition-colors ${active ? "border-transparent text-white" : "border-border bg-white text-text-strong hover:border-primary"}`}
            style={active ? { background: th.a } : undefined}>
            <I className={`w-6 h-6 mb-2 ${active ? "text-white" : ""}`} style={!active ? { color: th.a } : undefined} />
            <div className={`text-sm font-extrabold ${active ? "text-white" : "text-text-strong"}`}>{th.label}</div>
            <div className={`text-[11px] mt-0.5 ${active ? "text-white/80" : "text-text-muted"}`}>{faDigits(counts[k] || 0)} تور</div>
          </button>
        );
      })}
    </div>
  );
}
""".replace("'use client';", '"use client";', 1))

# ═════════ ۲) سایدبار فیلتر تور روی کامپوننت مادر ═════════
write("apps/web/src/components/tours/sections/TourFiltersSidebar.tsx", r"""'use client';
import { Backpack, CalendarDays, Clock, MapPin, Plane, Hotel, Bus, Users, Wallet } from "lucide-react";
import CategoryFiltersSidebar, { type FilterConfig } from "@/components/shared/filters/CategoryFiltersSidebar";

/** وضعیت فیلترهای تور — کلیدها با stateKey در config یکسان‌اند */
export type TourFiltersState = {
  categories: string[];
  destinations: string[];
  durations: string[];
  features: string[];
  departure: string;
  /** [0,0] یعنی «بدون فیلتر قیمت» */
  priceRange: [number, number];
};

export const DEFAULT_TOUR_FILTERS: TourFiltersState = {
  categories: [], destinations: [], durations: [], features: [], departure: "any", priceRange: [0, 0],
};

export const TOUR_DURATION_OPTIONS = [
  { id: "1-3", label: "۱ تا ۳ شب" },
  { id: "4-6", label: "۴ تا ۶ شب" },
  { id: "7-9", label: "۷ تا ۹ شب" },
  { id: "10+", label: "۱۰ شب و بیشتر" },
];

export const TOUR_DURATION_BUCKETS: Record<string, { min: number; max: number }> = {
  "1-3": { min: 1, max: 3 }, "4-6": { min: 4, max: 6 }, "7-9": { min: 7, max: 9 }, "10+": { min: 10, max: 999 },
};

export const TOUR_FEATURE_OPTIONS = [
  { id: "flight", label: "پرواز", icon: Plane },
  { id: "hotel", label: "هتل", icon: Hotel },
  { id: "transfer", label: "ترانسفر", icon: Bus },
  { id: "limited", label: "ظرفیت محدود", icon: Users },
];

export const TOUR_DEPARTURE_OPTIONS = [
  { value: "any", label: "هر زمان" },
  { value: "30", label: "تا ۳۰ روز" },
  { value: "60", label: "تا ۶۰ روز" },
  { value: "90", label: "تا ۹۰ روز" },
];

interface Props {
  filters: TourFiltersState;
  onChange: (f: TourFiltersState) => void;
  categories: { id: string; label: string }[];
  destinations: { id: string; label: string }[];
  bounds: [number, number];
  currencyLabel: string;
  priceStep?: number;
  compact?: boolean;
}

/** فیلتر تور — دقیقاً مثل هتل/مقصد از کامپوننت مادر CategoryFiltersSidebar استفاده می‌کند */
export default function TourFiltersSidebar({
  filters, onChange, categories, destinations, bounds, currencyLabel, priceStep, compact = false,
}: Props) {
  const config: FilterConfig[] = [];

  if (categories.length > 0) {
    config.push({
      type: "checkbox", stateKey: "categories", title: "دسته‌بندی",
      icon: <Backpack className="w-3.5 h-3.5" />,
      options: categories.map((c) => ({ id: c.id, label: c.label })),
    });
  }
  if (destinations.length > 0) {
    config.push({
      type: "checkbox", stateKey: "destinations", title: "مقصد",
      icon: <MapPin className="w-3.5 h-3.5" />,
      options: destinations.map((d) => ({ id: d.id, label: d.label })),
      defaultOpen: false,
    });
  }
  config.push({
    type: "checkbox", stateKey: "durations", title: "مدت سفر",
    icon: <Clock className="w-3.5 h-3.5" />, options: TOUR_DURATION_OPTIONS,
  });
  config.push({
    type: "select", stateKey: "departure", title: "نزدیک‌ترین حرکت",
    icon: <CalendarDays className="w-3.5 h-3.5" />,
    options: TOUR_DEPARTURE_OPTIONS, defaultValue: "any",
  });
  config.push({
    type: "amenities", stateKey: "features", title: "امکانات",
    icon: <Plane className="w-3.5 h-3.5" />, options: TOUR_FEATURE_OPTIONS, columns: 2,
  });
  if (bounds[1] > bounds[0]) {
    config.push({
      type: "price-range", stateKey: "priceRange",
      title: `محدوده قیمت (${currencyLabel})`,
      icon: <Wallet className="w-3.5 h-3.5" />,
      min: bounds[0], max: bounds[1], step: priceStep,
    });
  }

  return (
    <CategoryFiltersSidebar
      filters={filters}
      onChange={onChange}
      filterConfig={config}
      compact={compact}
    />
  );
}
""".replace("'use client';", '"use client";', 1))

# ═════════ ۳) بازنویسی ToursExplorer ═════════
write("apps/web/src/components/tours/explorer/ToursExplorer.tsx", r"""'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal, Search, LayoutGrid, Rows3, Heart, Scale, X, RotateCcw, Backpack, Undo2 } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { minTourPrice, nextTourDate, tourNights, tourHasFlight, tourHasHotel, tourHasTransfer, tourMinRemaining, tourDiscountPct, extractTourImages } from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import { SortSelect } from "@/components/shared/common";
import { FilterChips, MobileFilterSheet, type FilterChip } from "@/components/shared/filters";
import { KIND_THEME, CUR_LABEL, type KindKey } from "./theme";
import { TourGridCard, TourBoardRow } from "./TourCard";
import { QuickView, CompareModal } from "./QuickView";
import { ExperienceSwitcher } from "./ExperienceSwitcher";
import TourFiltersSidebar, { DEFAULT_TOUR_FILTERS, TOUR_DURATION_BUCKETS, TOUR_DURATION_OPTIONS, type TourFiltersState } from "../sections/TourFiltersSidebar";

const SORTS = [
  { key: "popular", label: "محبوب‌ترین" }, { key: "price_asc", label: "ارزان‌ترین" },
  { key: "price_desc", label: "گران‌ترین" }, { key: "duration", label: "کوتاه‌ترین" },
  { key: "departure", label: "نزدیک‌ترین حرکت" }, { key: "discount", label: "بیشترین تخفیف" },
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
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "Escape") { setQuick(null); setShowCmp(false); setMobile(false); }
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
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

  const catOpts = useMemo(() => {
    const m = new Map<string, { id: string; label: string; count: number }>();
    kindTours.forEach((t) => { if (t.category) { const e = m.get(t.category.id) || { id: t.category.id, label: t.category.name, count: 0 }; e.count++; m.set(t.category.id, e); } });
    return [...m.values()];
  }, [kindTours]);

  const destOpts = useMemo(() => {
    const m = new Map<string, { id: string; label: string; count: number }>();
    kindTours.forEach((t) => { const d = t.destination; if (!d) return; const e = m.get(d.id) || { id: d.id, label: d.name, count: 0 }; e.count++; m.set(d.id, e); });
    return [...m.values()].sort((a, b) => b.count - a.count);
  }, [kindTours]);

  const priceCur = useMemo(() => {
    const m = new Map<string, number>();
    kindTours.forEach((t) => { const c = t.primaryCurrency || "IRR"; m.set(c, (m.get(c) || 0) + 1); });
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "IRR";
  }, [kindTours]);

  const bounds = useMemo<[number, number]>(() => {
    const ps = kindTours.filter((t) => (t.primaryCurrency || "IRR") === priceCur).map(minTourPrice).filter((p) => p > 0);
    return ps.length ? [Math.min(...ps), Math.max(...ps)] : [0, 0];
  }, [kindTours, priceCur]);

  const priceStep = useMemo(() => {
    const span = bounds[1] - bounds[0]; if (span <= 0) return 1;
    const raw = span / 40; const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    return Math.max(1, Math.round(raw / mag) * mag);
  }, [bounds]);

  const priceActive = filters.priceRange[1] > 0;
  const sidebarFilters: TourFiltersState = { ...filters, priceRange: priceActive ? filters.priceRange : bounds };

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const pr = filters.priceRange[1] > 0 ? filters.priceRange : bounds;
    let r = kindTours.filter((t) => {
      if (query && !`${t.title} ${t.destination?.name || ""} ${t.category?.name || ""}`.toLowerCase().includes(query)) return false;
      if (savedOnly && !favs.includes(t.id)) return false;
      if (filters.categories.length && !filters.categories.includes(t.category?.id || "")) return false;
      if (filters.destinations.length && !filters.destinations.includes(t.destination?.id || "")) return false;
      if (filters.durations.length) {
        const n = tourNights(t);
        if (!filters.durations.some((id) => { const b = TOUR_DURATION_BUCKETS[id]; return b && n >= b.min && n <= b.max; })) return false;
      }
      if (filters.features.length) {
        if (filters.features.includes("flight") && !tourHasFlight(t)) return false;
        if (filters.features.includes("hotel") && !tourHasHotel(t)) return false;
        if (filters.features.includes("transfer") && !tourHasTransfer(t)) return false;
        if (filters.features.includes("limited")) { const rem = tourMinRemaining(t); if (!(rem > 0 && rem <= 5)) return false; }
      }
      if (filters.departure !== "any") {
        const nd = nextTourDate(t); if (!nd) return false;
        if ((new Date(nd.startDate).getTime() - now) / 86400000 > Number(filters.departure)) return false;
      }
      if (filters.priceRange[1] > 0 && (t.primaryCurrency || "IRR") === priceCur) {
        const p = minTourPrice(t); if (p < pr[0] || p > pr[1]) return false;
      }
      return true;
    });
    const by: Record<string, (a: ApiTour, b: ApiTour) => number> = {
      price_asc: (a, b) => minTourPrice(a) - minTourPrice(b),
      price_desc: (a, b) => minTourPrice(b) - minTourPrice(a),
      duration: (a, b) => tourNights(a) - tourNights(b),
      departure: (a, b) => (nextTourDate(a)?.startDate || "9999").localeCompare(nextTourDate(b)?.startDate || "9999"),
      discount: (a, b) => tourDiscountPct(b) - tourDiscountPct(a),
    };
    if (by[sort]) r = [...r].sort(by[sort]);
    return r;
  }, [kindTours, q, savedOnly, favs, filters, priceCur, sort, now, bounds]);

  useEffect(() => { setVisible(PAGE); }, [kind, q, filters, sort, savedOnly]);

  const changeKind = useCallback((k: KindKey) => {
    setKind(k);
    setFilters((f) => ({ ...f, priceRange: [0, 0] }));
  }, []);

  const toggleFav = useCallback((t: ApiTour) => {
    setFavs((prev) => {
      if (prev.includes(t.id)) { setToast({ msg: "از ذخیره‌شده‌ها حذف شد", undo: () => setFavs((p) => [...p, t.id]) }); return prev.filter((x) => x !== t.id); }
      setToast({ msg: "در لیست ذخیره‌شده‌ها قرار گرفت" }); return [...prev, t.id];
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

  const activeCount =
    filters.categories.length + filters.destinations.length + filters.durations.length + filters.features.length +
    (filters.departure !== "any" ? 1 : 0) + (priceActive ? 1 : 0);

  const chips: FilterChip[] = [
    ...(q ? [{ key: "q", label: `جستجو: ${q}`, onRemove: () => setQ("") }] : []),
    ...(savedOnly ? [{ key: "saved", label: "ذخیره‌شده‌ها", onRemove: () => setSavedOnly(false) }] : []),
    ...filters.categories.map((c) => ({ key: `c${c}`, label: catOpts.find((o) => o.id === c)?.label || "", onRemove: () => setFilters((f) => ({ ...f, categories: f.categories.filter((x) => x !== c) })) })),
    ...filters.destinations.map((d) => ({ key: `d${d}`, label: destOpts.find((o) => o.id === d)?.label || "مقصد", onRemove: () => setFilters((f) => ({ ...f, destinations: f.destinations.filter((x) => x !== d) })) })),
    ...filters.durations.map((d) => ({ key: `du${d}`, label: TOUR_DURATION_OPTIONS.find((o) => o.id === d)?.label || d, onRemove: () => setFilters((f) => ({ ...f, durations: f.durations.filter((x) => x !== d) })) })),
    ...filters.features.map((x) => ({ key: `f${x}`, label: ({ flight: "پرواز", hotel: "هتل", transfer: "ترانسفر", limited: "ظرفیت محدود" } as Record<string, string>)[x] || x, onRemove: () => setFilters((f) => ({ ...f, features: f.features.filter((y) => y !== x) })) })),
    ...(filters.departure !== "any" ? [{ key: "dep", label: `حرکت تا ${faDigits(filters.departure)} روز`, onRemove: () => setFilters((f) => ({ ...f, departure: "any" })) }] : []),
    ...(priceActive ? [{ key: "price", label: `${faDigits(filters.priceRange[0].toLocaleString())} – ${faDigits(filters.priceRange[1].toLocaleString())}`, onRemove: () => setFilters((f) => ({ ...f, priceRange: [0, 0] })) }] : []),
  ];

  const sidebarProps = {
    filters: sidebarFilters,
    onChange: setFilters,
    categories: catOpts,
    destinations: destOpts,
    bounds,
    currencyLabel: CUR_LABEL[priceCur] || priceCur,
    priceStep,
  };

  const shown = filtered.slice(0, visible);
  const cmpTours = cmp.map((id) => tours.find((t) => t.id === id)).filter(Boolean) as ApiTour[];

  return (
    <div className="tqx relative" style={{ ["--ex-a" as string]: th.a, ["--ex-b" as string]: th.b, ["--ex-c" as string]: th.c } as React.CSSProperties}>
      <ExperienceSwitcher kind={kind} setKind={changeKind} counts={counts} />

      <div className="flex gap-6 items-start">
        <aside className="hidden lg:block w-[280px] shrink-0 sticky top-24 max-h-[calc(100vh-130px)] overflow-y-auto">
          <TourFiltersSidebar {...sidebarProps} />
        </aside>

        <div className="flex-1 min-w-0">
          <div className="sticky top-16 z-30 mb-4 rounded-lg border border-border bg-white px-3 py-2.5 shadow-card flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[180px]">
              <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی تور یا مقصد…  ( / )"
                className="w-full h-10 ps-9 pe-3 rounded-lg border border-border bg-white text-xs outline-none focus:border-primary transition" />
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
            </div>
            <span className="text-[11px] text-text-muted whitespace-nowrap"><strong className="text-text-strong">{faDigits(filtered.length)}</strong> تور</span>
            <button onClick={() => setMobile(true)} className="lg:hidden h-10 px-3 rounded-lg border border-border text-xs font-bold inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4" />فیلتر{activeCount > 0 && <span className="px-1.5 rounded-full text-white text-[10px]" style={{ background: th.a }}>{faDigits(activeCount)}</span>}
            </button>
            <button onClick={() => setSavedOnly((v) => !v)} className={`h-10 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition ${savedOnly ? "text-white border-transparent" : "border-border text-text-strong hover:bg-bg-sec"}`} style={savedOnly ? { background: th.a } : undefined}>
              <Heart className={`w-4 h-4 ${savedOnly ? "fill-current" : ""}`} />{faDigits(favs.length)}
            </button>
            <SortSelect value={sort} onChange={setSort} options={SORTS} />
            <div className="inline-flex h-10 rounded-lg border border-border p-0.5 bg-bg-sec">
              {(["grid", "board"] as const).map((v) => { const I = v === "grid" ? LayoutGrid : Rows3; return (
                <button key={v} onClick={() => setView(v)} className={`px-3 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition ${view === v ? "bg-white shadow-sm text-text-strong" : "text-text-muted"}`}>
                  <I className="w-4 h-4" /><span className="hidden sm:inline">{v === "grid" ? "کارت" : "تابلو"}</span>
                </button>); })}
            </div>
          </div>

          <FilterChips chips={chips} className="mb-4" />

          {shown.length === 0 ? (
            <div className="rounded-lg border border-border bg-white p-14 text-center">
              <Backpack className="w-12 h-12 mx-auto mb-3 text-text-subtle" />
              <p className="text-sm font-extrabold text-text-strong mb-1">توری با این فیلترها پیدا نشد</p>
              <p className="text-xs text-text-muted mb-5">محدوده قیمت یا امکانات را بازتر کنید.</p>
              <button onClick={clearAll} className="px-5 py-2.5 rounded-lg text-white text-xs font-black inline-flex items-center gap-1.5" style={{ background: th.a }}>
                <RotateCcw className="w-3.5 h-3.5" />پاک کردن همه فیلترها
              </button>
            </div>
          ) : view === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {shown.map((t, i) => <TourGridCard key={t.id} t={t} i={i} now={now} fav={favs.includes(t.id)} onFav={() => toggleFav(t)} cmp={cmp.includes(t.id)} onCmp={() => toggleCmp(t)} onQuick={() => setQuick(t)} />)}
            </div>
          ) : (
            <div className="space-y-2.5">
              {shown.map((t, i) => <TourBoardRow key={t.id} t={t} i={i} now={now} fav={favs.includes(t.id)} onFav={() => toggleFav(t)} cmp={cmp.includes(t.id)} onCmp={() => toggleCmp(t)} onQuick={() => setQuick(t)} />)}
            </div>
          )}

          {visible < filtered.length && (
            <div className="mt-8 text-center">
              <button onClick={() => setVisible((v) => v + PAGE)} className="px-6 py-3 rounded-lg border border-border bg-white text-sm font-bold text-text-strong hover:shadow-md transition">
                نمایش بیشتر ({faDigits(filtered.length - visible)} مورد دیگر)
              </button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {cmpTours.length > 0 && (
          <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[900] flex items-center gap-3 rounded-lg bg-white shadow-2xl border border-border px-4 py-3">
            <Scale className="w-4 h-4" style={{ color: th.a }} />
            <div className="flex -space-x-2">
              {cmpTours.map((t) => { const im = extractTourImages(t.images)[0]; return (
                <div key={t.id} className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-white bg-bg-sec">
                  {im ? <Image src={im} alt={t.title} fill unoptimized sizes="36px" className="object-cover" /> : null}
                </div>); })}
            </div>
            <span className="text-xs font-bold text-text-strong">{faDigits(cmpTours.length)} تور انتخاب شد</span>
            <button onClick={() => setShowCmp(true)} className="px-4 py-2 rounded-lg text-white text-xs font-black" style={{ background: th.a }}>مقایسه</button>
            <button onClick={() => setCmp([])} className="w-8 h-8 rounded-md grid place-items-center text-slate-500 hover:bg-bg-sec"><X className="w-4 h-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            className="fixed bottom-4 right-4 z-[990] flex items-center gap-3 rounded-lg bg-slate-900 text-white px-4 py-3 shadow-2xl text-xs font-bold">
            {toast.msg}
            {toast.undo && <button onClick={() => { toast.undo?.(); setToast(null); }} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/15 hover:bg-white/25"><Undo2 className="w-3 h-3" />بازگردانی</button>}
          </motion.div>
        )}
      </AnimatePresence>

      <QuickView tour={quick} onClose={() => setQuick(null)} />
      {showCmp && <CompareModal tours={cmpTours} onClose={() => setShowCmp(false)} onRemove={(id) => setCmp((p) => p.filter((x) => x !== id))} />}
      <MobileFilterSheet open={mobile} onClose={() => setMobile(false)} resultCount={filtered.length} resultLabel="نمایش نتایج">
        <TourFiltersSidebar {...sidebarProps} compact />
      </MobileFilterSheet>
    </div>
  );
}
""".replace("'use client';", '"use client";', 1))

# ═════════ ۴) کامپوننت مادر: نوع select + step + تشخیص دقیق فیلتر فعال ═════════
MOTHER = "apps/web/src/components/shared/filters/CategoryFiltersSidebar.tsx"
patch(MOTHER, """export interface PriceRangeFilterConfig extends BaseFilterConfig {
  type: "price-range";
  min: number;
  max: number;
}""", """export interface PriceRangeFilterConfig extends BaseFilterConfig {
  type: "price-range";
  min: number;
  max: number;
  step?: number;
}

export interface SelectFilterConfig extends BaseFilterConfig {
  type: "select";
  options: Array<{ value: string; label: string }>;
  defaultValue?: string;
}""")
patch(MOTHER, "  | PriceRangeFilterConfig;", "  | PriceRangeFilterConfig\n  | SelectFilterConfig;")
patch(MOTHER, """  const hasActive = filterConfig.some((config) => {
    const value = filters[config.stateKey];
    if (Array.isArray(value) && value.length === 2) {
      // Price range
      return value[0] > 0 || value[1] < 10000000;
    }
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "string") return value.length > 0;
    if (typeof value === "number") return value > 0;
    return false;
  });""", """  const hasActive = filterConfig.some((config) => {
    const value = filters[config.stateKey];
    if (config.type === "price-range") {
      const [lo, hi] = (value as [number, number]) ?? [config.min, config.max];
      return lo > config.min || hi < config.max;
    }
    if (config.type === "select") {
      return String(value ?? "") !== String(config.defaultValue ?? "");
    }
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "string") return value.length > 0;
    if (typeof value === "number") return value > 0;
    return false;
  });""")
patch(MOTHER, """      case "price-range":
        return [config.min, config.max];
      default:
        return null;""", """      case "price-range":
        return [config.min, config.max];
      case "select":
        return config.defaultValue ?? "";
      default:
        return null;""")
patch(MOTHER, """            <PriceRangeSlider
              min={config.min}
              max={config.max}
              value={filters[stateKey] || [config.min, config.max]}
              onChange={(range) => onChange({ ...filters, [stateKey]: range })}
            />
          </FilterSection>
        );

      default:
        return null;""", """            <PriceRangeSlider
              min={config.min}
              max={config.max}
              step={config.step}
              value={filters[stateKey] || [config.min, config.max]}
              onChange={(range) => onChange({ ...filters, [stateKey]: range })}
            />
          </FilterSection>
        );

      case "select":
        return (
          <FilterSection
            title={config.title}
            icon={config.icon}
            defaultOpen={config.defaultOpen}
          >
            <select
              value={filters[stateKey] ?? config.defaultValue ?? ""}
              onChange={(e) => onChange({ ...filters, [stateKey]: e.target.value })}
              className="w-full h-9 px-3 rounded-md border border-border bg-white text-xs font-bold text-text outline-none focus:border-primary cursor-pointer"
            >
              {config.options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </FilterSection>
        );

      default:
        return null;""")

# ═════════ ۵) پالت ثابت برند (حذف تغییر رنگ با نوع تور) ═════════
patch("apps/web/src/components/tours/explorer/theme.ts", """export const KIND_THEME: Record<KindKey, KindTheme> = {
  ALL:      { label: "همه تورها",  a: "#0e5563", b: "#22d3ee", c: "#f59e0b" },
  SINGLE:   { label: "تور تکی",    a: "#065f46", b: "#10b981", c: "#a3e635" },
  COMBINED: { label: "تور ترکیبی", a: "#4c1d95", b: "#d946ef", c: "#f59e0b" },
  CRUISE:   { label: "کشتی کروز",  a: "#0c4a6e", b: "#38bdf8", c: "#22d3ee" },
  TRAIN:    { label: "قطار",       a: "#7c2d12", b: "#f59e0b", c: "#ef4444" },
};""", """/** پالت ثابت برند — بدون تغییر رنگ بر اساس نوع تور (بدون افکت رنگ) */
const BRAND = { a: "#0e5563", b: "#0e5563", c: "#0e5563" };
export const KIND_THEME: Record<KindKey, KindTheme> = {
  ALL:      { label: "همه تورها",  ...BRAND },
  SINGLE:   { label: "تور تکی",    ...BRAND },
  COMBINED: { label: "تور ترکیبی", ...BRAND },
  CRUISE:   { label: "کشتی کروز",  ...BRAND },
  TRAIN:    { label: "قطار",       ...BRAND },
};""")

# ═════════ ۶) کارت‌ها: حذف گرادیان/بلر + شمارش معکوس بدون ثانیه ═════════
CARD = "apps/web/src/components/tours/explorer/TourCard.tsx"
rex(CARD, r"linear-gradient\(135deg,\s*var\(--ex-a\),\s*var\(--ex-b\)\)", "var(--ex-a)")
rex(CARD, r"\{faDigits\(cd\.d\)\}\s*(?:روز|ر)\s*\{faDigits\(String\(cd\.h\)\.padStart\(2,\s*\"0\"\)\)\}:\{faDigits\(String\(cd\.m\)\.padStart\(2,\s*\"0\"\)\)\}:\{faDigits\(String\(cd\.s\)\.padStart\(2,\s*\"0\"\)\)\}",
    "{faDigits(cd.d)} روز و {faDigits(cd.h)} ساعت")
rex(CARD, r" backdrop-blur", "", required=False)
patch(CARD, 'className="tqx-board group grid', 'className="group grid', required=False)
patch(CARD, 'hover:border-[color:var(--ex-b)] transition"', 'hover:border-[color:var(--ex-b)] transition hover:shadow-md hover:-translate-x-0.5"', required=False)
rex("apps/web/src/components/tours/explorer/QuickView.tsx",
    r"linear-gradient\(135deg,\s*var\(--ex-a\),\s*var\(--ex-b\)\)", "var(--ex-a)", required=False)

# ═════════ ۷) حذف فایل ریل‌ها ═════════
rails = ROOT/"apps/web/src/components/tours/explorer/Rails.tsx"
if rails.exists(): rails.unlink(); ok("حذف شد: explorer/Rails.tsx")
else: skip("Rails.tsx قبلاً حذف شده")

print("\n══════ تمام ══════")
