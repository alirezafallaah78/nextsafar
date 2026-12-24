"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Scale, X, RotateCcw, Backpack, Undo2 } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { extractTourImages } from "@/lib/api/tours";
import { useFavorites, migrateLegacyTourIds } from "@/lib/favorites";
import type { ApiTour } from "@/types/tour";
import { ListingToolbar, type SortOption, type SortOptionConfig, type ViewMode } from "@/components/shared/listing";
import { FilterChips, MobileFilterSheet, type FilterChip } from "@/components/shared/filters";
import ToursSearchPanel from "./ToursSearchPanel";
import { KIND_THEME, CUR_LABEL, type KindKey } from "./theme";
import { TourGridCard, TourBoardRow } from "./TourCard";
import { QuickView, CompareModal } from "./QuickView";
import { ExperienceSwitcher } from "./ExperienceSwitcher";
import TourFiltersSidebar from "../sections/TourFiltersSidebar";
import { TourCta, TourIconButton } from "../ui/buttons";
import {
  DEFAULT_TOUR_FILTERS, DURATION_BUCKETS, SERVICE_LABELS, TRANSPORT_LABELS, STAR_LABELS,
  AVAILABILITY_LABELS, DEPARTURE_OPTIONS, buildTourFilterOptions, matchesTour, sortTours,
  countActiveFilters, priceFilterActive, monthLabel,
  type TourFiltersState, type Availability,
} from "../filters/tour-filter-engine";

const TOUR_SORTS: SortOptionConfig[] = [
  { value: "popular", label: "محبوب‌ترین" },
  { value: "price_asc", label: "ارزان‌ترین" },
  { value: "price_desc", label: "گران‌ترین" },
  { value: "duration", label: "کوتاه‌ترین" },
  { value: "departure", label: "نزدیک‌ترین حرکت" },
  { value: "discount", label: "بیشترین تخفیف" },
  { value: "capacity", label: "بیشترین ظرفیت" },
];

const PAGE = 9;

export default function ToursExplorer({ tours, serverNow }: { tours: ApiTour[]; serverNow: number }) {
  const [kind, setKind] = useState<KindKey>("ALL");
  const [filters, setFilters] = useState<TourFiltersState>(DEFAULT_TOUR_FILTERS);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortOption>("popular");
  const [view, setView] = useState<ViewMode>("grid");
  const [savedOnly, setSavedOnly] = useState(false);
  const { items: favItems, toggle } = useFavorites();
  const tourFavKeys = useMemo(() => favItems.filter((i) => i.source === "tour").map((i) => i.key), [favItems]);
  const tourFavCount = tourFavKeys.length;
  const [cmp, setCmp] = useState<string[]>([]);
  const [quick, setQuick] = useState<ApiTour | null>(null);
  const [showCmp, setShowCmp] = useState(false);
  const [visible, setVisible] = useState(PAGE);
  const [now, setNow] = useState(serverNow);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [mobile, setMobile] = useState(false);
  const desktopSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 4200); return () => clearTimeout(id); }, [toast]);
  useEffect(() => { const t = setTimeout(() => setNow(Date.now()), 0); const id = setInterval(() => setNow(Date.now()), 60_000); return () => { clearTimeout(t); clearInterval(id); }; }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        e.preventDefault();
        desktopSearchRef.current?.querySelector("input")?.focus();
      }
      if (e.key === "Escape") { setQuick(null); setShowCmp(false); setMobile(false); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  useEffect(() => {
    migrateLegacyTourIds("tqx-favs", (id) => {
      const t = tours.find((x) => x.id === id);
      return t ? { source: "tour", title: t.title, image: extractTourImages(t.images)[0] ?? null, url: `/tours/${t.slug}` } : null;
    });
  }, [tours]);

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
      if (savedOnly && !tourFavKeys.includes(`tour-${t.id}`)) return false;
      return matchesTour(t, filters, ctx);
    });
    return sortTours(list, sort, now);
  }, [kindTours, q, savedOnly, tourFavKeys, filters, sort, now, options.currency, options.bounds]);

  useEffect(() => { setVisible(PAGE); }, [kind, q, filters, sort, savedOnly]);

  const patch = useCallback((p: Partial<TourFiltersState>) => setFilters((f) => ({ ...f, ...p })), []);
  const changeKind = useCallback((k: KindKey) => { setKind(k); setFilters(DEFAULT_TOUR_FILTERS); }, []);

  const toggleFav = useCallback((t: ApiTour) => {
    const key = `tour-${t.id}`;
    const meta = { source: "tour", title: t.title, image: extractTourImages(t.images)[0] ?? null, url: `/tours/${t.slug}` };
    const wasFav = tourFavKeys.includes(key);
    toggle(key, meta);
    setToast(wasFav
      ? { msg: "از ذخیره‌شده‌ها حذف شد", undo: () => toggle(key, meta) }
      : { msg: "در لیست ذخیره‌شده‌ها قرار گرفت" });
  }, [tourFavKeys, toggle]);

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
  const hasTray = cmp.length > 0;

  const chips: FilterChip[] = [
    ...(q ? [{ key: "q", label: `جستجو: ${q}`, onRemove: () => setQ("") }] : []),
    ...(savedOnly ? [{ key: "saved", label: "ذخیره‌شده‌ها", onRemove: () => setSavedOnly(false) }] : []),
    ...filters.destinations.map((id) => ({
      key: `dest-${id}`, label: options.destinations.find((o) => o.id === id)?.label ?? "مقصد",
      onRemove: () => patch({ destinations: filters.destinations.filter((x) => x !== id) }),
    })),
    ...filters.months.map((id) => ({
      key: `month-${id}`, label: monthLabel(id),
      onRemove: () => patch({ months: filters.months.filter((x) => x !== id) }),
    })),
    ...filters.durations.map((id) => ({
      key: `dur-${id}`, label: DURATION_BUCKETS.find((b) => b.id === id)?.label ?? id,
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
      key: `cat-${id}`, label: options.categories.find((o) => o.id === id)?.label ?? "دسته",
      onRemove: () => patch({ categories: filters.categories.filter((x) => x !== id) }),
    })),
    ...(filters.availability !== "any" ? [{
      key: "avail", label: AVAILABILITY_LABELS[filters.availability as Availability],
      onRemove: () => patch({ availability: "any" }),
    }] : []),
    ...(filters.departure !== "any" ? [{
      key: "dep", label: DEPARTURE_OPTIONS.find((d) => d.value === filters.departure)?.label ?? "حرکت",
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

  const savedButton = (size: "sm" | "md") => (
    <TourCta
      variant="outline" active={savedOnly} onClick={() => setSavedOnly((v) => !v)}
      size={size}
    >
      <Heart className={`h-4 w-4 ${savedOnly ? "fill-current" : ""}`} />
      ذخیره‌شده‌ها ({faDigits(tourFavCount)})
    </TourCta>
  );

  return (
    <div className="tqx relative min-w-0" style={{ ["--ex-a" as string]: th.a, ["--ex-b" as string]: th.b, ["--ex-c" as string]: th.c } as React.CSSProperties}>
      <ExperienceSwitcher kind={kind} setKind={changeKind} counts={counts} />

      <div className="flex min-w-0 items-start gap-6">
        <aside className="sticky top-[var(--ns-header-offset)] hidden max-h-[calc(100dvh-var(--ns-header-offset)-2rem)] w-[280px] shrink-0 overflow-y-auto overscroll-contain lg:block xl:w-[290px]">
          <TourFiltersSidebar filters={filters} onChange={setFilters} options={options} filteredCount={filtered.length} />
        </aside>

        <div className="min-w-0 flex-1">
          <ToursSearchPanel
            value={q}
            onChange={setQ}
            searchRef={desktopSearchRef}
            savedAction={savedButton("md")}
          />

          <ListingToolbar
            filteredCount={filtered.length}
            activeCount={activeCount}
            totalCount={kindTours.length}
            sortBy={sort}
            view={view}
            onSortChange={setSort}
            onViewChange={setView}
            onMobileFilterClick={() => setMobile(true)}
            sortOptions={TOUR_SORTS}
            itemLabel="تور"
            counterAside={savedButton("sm")}
          />

          <FilterChips chips={chips} className="mb-3 lg:mb-4" onClearAll={chips.length > 1 ? clearAll : undefined} />

          {shown.length === 0 ? (
            <div className="rounded-lg border border-border bg-white p-8 text-center sm:p-14">
              <Backpack className="mx-auto mb-3 h-12 w-12 text-text-subtle" />
              <p className="mb-1 text-sm font-extrabold text-text-strong">توری با این فیلترها پیدا نشد</p>
              <p className="mb-5 text-[12px] text-text-muted">محدوده قیمت، ماه حرکت یا خدمات را بازتر کنید.</p>
              <TourCta onClick={clearAll} size="md"><RotateCcw className="h-3.5 w-3.5" />پاک کردن همه فیلترها</TourCta>
            </div>
          ) : view === "grid" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {shown.map((t, i) => (
                <TourGridCard key={t.id} t={t} i={i} now={now} fav={tourFavKeys.includes(`tour-${t.id}`)} onFav={() => toggleFav(t)} cmp={cmp.includes(t.id)} onCmp={() => toggleCmp(t)} onQuick={() => setQuick(t)} />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {shown.map((t, i) => (
                <TourBoardRow key={t.id} t={t} i={i} now={now} fav={tourFavKeys.includes(`tour-${t.id}`)} onFav={() => toggleFav(t)} cmp={cmp.includes(t.id)} onCmp={() => toggleCmp(t)} onQuick={() => setQuick(t)} />
              ))}
            </div>
          )}

          {visible < filtered.length && (
            <div className="mt-6 text-center sm:mt-8">
              <TourCta variant="outline" size="lg" onClick={() => setVisible((v) => v + PAGE)} className="w-full sm:w-auto">
                نمایش بیشتر ({faDigits(filtered.length - visible)} مورد دیگر)
              </TourCta>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {cmpTours.length > 0 && (
          <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }}
            className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[900] flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2.5 shadow-2xl sm:inset-x-auto sm:left-1/2 sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:gap-3 sm:px-4 sm:py-3">
            <Scale className="hidden h-4 w-4 shrink-0 text-primary sm:block" />
            <div className="hidden -space-x-2 sm:flex">
              {cmpTours.map((t) => {
                const im = extractTourImages(t.images)[0];
                return (
                  <div key={t.id} className="relative h-9 w-9 overflow-hidden rounded-md border-2 border-white bg-bg-sec">
                    {im ? <Image src={im} alt={t.title} fill unoptimized sizes="36px" className="object-cover" /> : null}
                  </div>
                );
              })}
            </div>
            <span className="min-w-0 flex-1 truncate text-[12px] font-bold text-text-strong sm:flex-none">
              {faDigits(cmpTours.length)} تور انتخاب شد
            </span>
            <TourCta onClick={() => setShowCmp(true)} size="sm">مقایسه</TourCta>
            <TourIconButton label="پاک کردن مقایسه" onClick={() => { setCmp([]); setShowCmp(false); }} size="xs"><X className="h-4 w-4" /></TourIconButton>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            className={`fixed inset-x-2 z-[990] flex items-center gap-3 rounded-lg bg-slate-900 px-4 py-3 text-[12px] font-bold text-white shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-[360px] ${
              hasTray ? "bottom-[5.5rem]" : "bottom-[max(1rem,env(safe-area-inset-bottom))]"
            }`}>
            <span className="min-w-0 flex-1">{toast.msg}</span>
            {toast.undo && (
              <TourCta variant="onDark" size="xs" onClick={() => { toast.undo?.(); setToast(null); }}>
                <Undo2 className="h-3 w-3" />بازگردانی
              </TourCta>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <QuickView tour={quick} onClose={() => setQuick(null)} />
      <CompareModal open={showCmp} tours={cmpTours} onClose={() => setShowCmp(false)} onRemove={(id) => { const next = cmp.filter((x) => x !== id); setCmp(next); if (next.length === 0) setShowCmp(false); }} />

      <MobileFilterSheet open={mobile} onClose={() => setMobile(false)} resultCount={filtered.length} resultLabel="تور">
        <TourFiltersSidebar filters={filters} onChange={setFilters} options={options} filteredCount={filtered.length} compact />
      </MobileFilterSheet>
    </div>
  );
}
