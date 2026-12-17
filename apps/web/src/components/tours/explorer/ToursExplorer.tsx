"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal, Search, LayoutGrid, Rows3, Heart, Scale, X, RotateCcw, Backpack, Undo2 } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { minTourPrice, nextTourDate, tourNights, tourHasFlight, tourHasHotel, tourHasTransfer, tourMinRemaining, tourDiscountPct, extractTourImages } from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import { SortSelect } from "@/components/shared/common";
import { FilterSection, CheckboxGroupFilter, FilterChips, MobileFilterSheet, type FilterChip } from "@/components/shared/filters";
import { KIND_THEME, CUR_LABEL, type KindKey } from "./theme";
import { TourGridCard, TourBoardRow } from "./TourCard";
import { QuickView, CompareModal } from "./QuickView";
import { ExperienceSwitcher, DestinationRail, SpotlightRail, PriceHistogram, type DestItem } from "./Rails";

const SORTS = [
  { key: "popular", label: "محبوب‌ترین" }, { key: "price_asc", label: "ارزان‌ترین" },
  { key: "price_desc", label: "گران‌ترین" }, { key: "duration", label: "کوتاه‌ترین" },
  { key: "departure", label: "نزدیک‌ترین حرکت" }, { key: "discount", label: "بیشترین تخفیف" },
] as const;
const DURS = [
  { id: "1-3", label: "۱ تا ۳ شب", min: 1, max: 3 }, { id: "4-6", label: "۴ تا ۶ شب", min: 4, max: 6 },
  { id: "7-9", label: "۷ تا ۹ شب", min: 7, max: 9 }, { id: "10+", label: "۱۰ شب و بیشتر", min: 10, max: 999 },
];
const FEATS = [{ id: "flight", label: "پرواز" }, { id: "hotel", label: "هتل" }, { id: "transfer", label: "ترانسفر" }, { id: "limited", label: "ظرفیت محدود" }];
const PAGE = 9;
const FAV_KEY = "tqx-favs";

const CSS = `
.tqx-rail::-webkit-scrollbar{height:8px}
.tqx-rail::-webkit-scrollbar-track{background:rgba(14,85,99,.08);border-radius:99px}
.tqx-rail::-webkit-scrollbar-thumb{background:var(--ex-b);border-radius:99px}
.tqx-rail::-webkit-scrollbar-thumb:hover{background:var(--ex-a)}
.tqx-drawer::-webkit-scrollbar{width:8px}
.tqx-drawer::-webkit-scrollbar-track{background:rgba(14,85,99,.06)}
.tqx-drawer::-webkit-scrollbar-thumb{background:var(--ex-b);border-radius:99px}
.tqx-drawer::-webkit-scrollbar-thumb:hover{background:var(--ex-a)}
@keyframes tqxFloat{0%{transform:translate3d(-3%,-2%,0) scale(1)}100%{transform:translate3d(4%,3%,0) scale(1.14)}}
.tqx-aurora{animation:tqxFloat 16s ease-in-out infinite alternate}
.tqx-board{transition:transform .3s,border-color .3s,box-shadow .3s}
.tqx-board:hover{transform:translateX(-3px);box-shadow:0 8px 24px rgba(10,40,50,.10)}
`;

export default function ToursExplorer({ tours }: { tours: ApiTour[] }) {
  const [kind, setKind] = useState<KindKey>("ALL");
  const [dest, setDest] = useState<string | null>(null);
  const [cats, setCats] = useState<string[]>([]);
  const [durs, setDurs] = useState<string[]>([]);
  const [feats, setFeats] = useState<string[]>([]);
  const [dep, setDep] = useState("any");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("popular");
  const [view, setView] = useState<"grid" | "board">("grid");
  const [range, setRange] = useState<[number, number] | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [favs, setFavs] = useState<string[]>([]);
  const [cmp, setCmp] = useState<string[]>([]);
  const [quick, setQuick] = useState<ApiTour | null>(null);
  const [showCmp, setShowCmp] = useState(false);
  const [visible, setVisible] = useState(PAGE);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [mobile, setMobile] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { try { const raw = localStorage.getItem(FAV_KEY); if (raw) setFavs(JSON.parse(raw)); } catch { /* noop */ } }, []);
  useEffect(() => { try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch { /* noop */ } }, [favs]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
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

  const kindTours = useMemo(() => tours.filter((t) =>
    (kind === "ALL" || (t.tourKind || "SINGLE") === kind) && (!dest || t.destination?.id === dest)
  ), [tours, kind, dest]);

  const dests: DestItem[] = useMemo(() => {
    const m = new Map<string, DestItem>();
    tours.filter((t) => kind === "ALL" || (t.tourKind || "SINGLE") === kind).forEach((t) => {
      const d = t.destination; if (!d) return;
      const e = m.get(d.id) || { id: d.id, name: d.name, count: 0, min: Infinity, image: d.image || d.banner || extractTourImages(t.images)[0] || "" };
      e.count++; const p = minTourPrice(t); if (p > 0) e.min = Math.min(e.min, p);
      m.set(d.id, e);
    });
    return [...m.values()].map((x) => ({ ...x, min: Number.isFinite(x.min) ? x.min : 0 })).sort((a, b) => b.count - a.count).slice(0, 12);
  }, [tours, kind]);

  const catOpts = useMemo(() => {
    const m = new Map<string, { label: string; count: number }>();
    kindTours.forEach((t) => { if (t.category) { const e = m.get(t.category.id) || { label: t.category.name, count: 0 }; e.count++; m.set(t.category.id, e); } });
    return [...m.entries()].map(([id, v]) => ({ id, label: v.label, count: v.count }));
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
  const step = useMemo(() => {
    const span = bounds[1] - bounds[0]; if (span <= 0) return 1;
    const raw = span / 40; const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    return Math.max(1, Math.round(raw / mag) * mag);
  }, [bounds]);

  const spotlight = useMemo(() => [...kindTours]
    .sort((a, b) => (tourDiscountPct(b) - tourDiscountPct(a)) || ((nextTourDate(a)?.startDate || "9999").localeCompare(nextTourDate(b)?.startDate || "9999")))
    .slice(0, 5), [kindTours]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    let r = kindTours.filter((t) => {
      if (query && !`${t.title} ${t.destination?.name || ""} ${t.category?.name || ""}`.toLowerCase().includes(query)) return false;
      if (savedOnly && !favs.includes(t.id)) return false;
      if (cats.length && !cats.includes(t.category?.id || "")) return false;
      if (durs.length) { const n = tourNights(t); if (!durs.some((id) => { const b = DURS.find((x) => x.id === id); return b && n >= b.min && n <= b.max; })) return false; }
      if (feats.length) {
        if (feats.includes("flight") && !tourHasFlight(t)) return false;
        if (feats.includes("hotel") && !tourHasHotel(t)) return false;
        if (feats.includes("transfer") && !tourHasTransfer(t)) return false;
        if (feats.includes("limited")) { const rem = tourMinRemaining(t); if (!(rem > 0 && rem <= 5)) return false; }
      }
      if (dep !== "any") { const nd = nextTourDate(t); if (!nd) return false; if ((new Date(nd.startDate).getTime() - now) / 86400000 > Number(dep)) return false; }
      if (range && (t.primaryCurrency || "IRR") === priceCur) { const p = minTourPrice(t); if (p < range[0] || p > range[1]) return false; }
      return true;
    });
    const by = {
      price_asc: (a: ApiTour, b: ApiTour) => minTourPrice(a) - minTourPrice(b),
      price_desc: (a: ApiTour, b: ApiTour) => minTourPrice(b) - minTourPrice(a),
      duration: (a: ApiTour, b: ApiTour) => tourNights(a) - tourNights(b),
      departure: (a: ApiTour, b: ApiTour) => (nextTourDate(a)?.startDate || "9999").localeCompare(nextTourDate(b)?.startDate || "9999"),
      discount: (a: ApiTour, b: ApiTour) => tourDiscountPct(b) - tourDiscountPct(a),
    } as Record<string, (a: ApiTour, b: ApiTour) => number>;
    if (by[sort]) r = [...r].sort(by[sort]);
    return r;
  }, [kindTours, q, savedOnly, favs, cats, durs, feats, dep, range, priceCur, sort, now]);

  useEffect(() => { setVisible(PAGE); }, [kind, dest, q, cats, durs, feats, dep, range, sort, savedOnly]);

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
  const clearAll = () => { setQ(""); setCats([]); setDurs([]); setFeats([]); setDep("any"); setRange(null); setSavedOnly(false); setDest(null); };

  const activeCount = cats.length + durs.length + feats.length + (q ? 1 : 0) + (dep !== "any" ? 1 : 0) + (range ? 1 : 0) + (savedOnly ? 1 : 0) + (dest ? 1 : 0);
  const chips: FilterChip[] = [
    ...(q ? [{ key: "q", label: `جستجو: ${q}`, onRemove: () => setQ("") }] : []),
    ...(dest ? [{ key: "dest", label: dests.find((d) => d.id === dest)?.name || "مقصد", onRemove: () => setDest(null) }] : []),
    ...(savedOnly ? [{ key: "saved", label: "ذخیره‌شده‌ها", onRemove: () => setSavedOnly(false) }] : []),
    ...cats.map((c) => ({ key: `c${c}`, label: catOpts.find((o) => o.id === c)?.label || "", onRemove: () => setCats((p) => p.filter((x) => x !== c)) })),
    ...durs.map((d) => ({ key: `d${d}`, label: DURS.find((b) => b.id === d)?.label || "", onRemove: () => setDurs((p) => p.filter((x) => x !== d)) })),
    ...feats.map((f) => ({ key: `f${f}`, label: FEATS.find((x) => x.id === f)?.label || "", onRemove: () => setFeats((p) => p.filter((x) => x !== f)) })),
    ...(dep !== "any" ? [{ key: "dep", label: `حرکت تا ${faDigits(dep)} روز`, onRemove: () => setDep("any") }] : []),
    ...(range ? [{ key: "price", label: `${faDigits(range[0].toLocaleString())} – ${faDigits(range[1].toLocaleString())}`, onRemove: () => setRange(null) }] : []),
  ];

  const sidebar = (
    <>
      {catOpts.length > 0 && <FilterSection title="دسته‌بندی" badge={cats.length}><CheckboxGroupFilter options={catOpts} selected={cats} onChange={(v) => setCats(v as string[])} /></FilterSection>}
      {bounds[1] > bounds[0] && <FilterSection title={`محدوده قیمت (${CUR_LABEL[priceCur] || priceCur})`}><PriceHistogram bounds={bounds} range={range} setRange={setRange} step={step} /></FilterSection>}
      <FilterSection title="مدت سفر" badge={durs.length}><CheckboxGroupFilter options={DURS.map((b) => ({ id: b.id, label: b.label }))} selected={durs} onChange={(v) => setDurs(v as string[])} /></FilterSection>
      <FilterSection title="نزدیک‌ترین حرکت">
        <select value={dep} onChange={(e) => setDep(e.target.value)} className="w-full h-9 px-3 rounded-md border border-black/10 bg-white text-xs font-bold outline-none">
          <option value="any">هر زمان</option><option value="30">تا ۳۰ روز</option><option value="60">تا ۶۰ روز</option><option value="90">تا ۹۰ روز</option>
        </select>
      </FilterSection>
      <FilterSection title="امکانات" badge={feats.length}><CheckboxGroupFilter options={FEATS} selected={feats} onChange={(v) => setFeats(v as string[])} /></FilterSection>
    </>
  );

  const shown = filtered.slice(0, visible);
  const cmpTours = cmp.map((id) => tours.find((t) => t.id === id)).filter(Boolean) as ApiTour[];

  return (
    <div className="tqx relative isolate" style={{ ["--ex-a" as string]: th.a, ["--ex-b" as string]: th.b, ["--ex-c" as string]: th.c } as React.CSSProperties}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="tqx-aurora absolute -top-24 right-[-10%] w-[520px] h-[420px] rounded-full blur-[90px] opacity-[0.16]" style={{ background: `radial-gradient(circle at 30% 30%, ${th.b}, transparent 65%)` }} />
        <div className="tqx-aurora absolute top-[38%] left-[-12%] w-[460px] h-[380px] rounded-full blur-[100px] opacity-[0.13]" style={{ background: `radial-gradient(circle at 60% 40%, ${th.c}, transparent 65%)`, animationDelay: "-7s" }} />
      </div>

      <ExperienceSwitcher kind={kind} setKind={setKind} counts={counts} />
      <DestinationRail dests={dests} active={dest} setDest={setDest} />
      <SpotlightRail tours={spotlight} now={now} onQuick={setQuick} />

      <div className="flex gap-6 items-start">
        <aside className="hidden lg:block w-[264px] shrink-0 sticky top-24 max-h-[calc(100vh-130px)] overflow-y-auto tqx-drawer rounded-2xl border border-black/5 bg-white/85 backdrop-blur p-4 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-extrabold text-text-strong inline-flex items-center gap-1.5"><SlidersHorizontal className="w-4 h-4" style={{ color: th.a }} />فیلترها</span>
            {activeCount > 0 && <button onClick={clearAll} className="text-[11px] font-bold inline-flex items-center gap-1" style={{ color: th.a }}><RotateCcw className="w-3 h-3" />پاک کردن</button>}
          </div>
          {sidebar}
        </aside>

        <div className="flex-1 min-w-0">
          <div className="sticky top-16 z-30 mb-4 rounded-2xl border border-black/5 bg-white/85 backdrop-blur px-3 py-2.5 shadow-sm flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[180px]">
              <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی تور یا مقصد…  ( / )"
                className="w-full h-10 ps-9 pe-3 rounded-xl border border-black/10 bg-white text-xs outline-none focus:border-[color:var(--ex-b)] transition" />
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
            </div>
            <span className="text-[11px] text-text-muted whitespace-nowrap"><strong className="text-text-strong">{faDigits(filtered.length)}</strong> تور</span>
            <button onClick={() => setMobile(true)} className="lg:hidden h-10 px-3 rounded-xl border border-black/10 text-xs font-bold inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4" />فیلتر{activeCount > 0 && <span className="px-1.5 rounded-full text-white text-[10px]" style={{ background: th.a }}>{faDigits(activeCount)}</span>}
            </button>
            <button onClick={() => setSavedOnly((v) => !v)} className={`h-10 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition ${savedOnly ? "text-white border-transparent" : "border-black/10 text-text-strong hover:bg-bg-sec"}`} style={savedOnly ? { background: th.a } : undefined}>
              <Heart className={`w-4 h-4 ${savedOnly ? "fill-current" : ""}`} />{faDigits(favs.length)}
            </button>
            <SortSelect value={sort} onChange={setSort} options={SORTS} />
            <div className="inline-flex h-10 rounded-xl border border-black/10 p-0.5 bg-bg-sec">
              {(["grid", "board"] as const).map((v) => { const I = v === "grid" ? LayoutGrid : Rows3; return (
                <button key={v} onClick={() => setView(v)} className={`px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition ${view === v ? "bg-white shadow-sm text-text-strong" : "text-text-muted"}`}>
                  <I className="w-4 h-4" /><span className="hidden sm:inline">{v === "grid" ? "کارت" : "تابلو"}</span>
                </button>); })}
            </div>
          </div>

          <FilterChips chips={chips} className="mb-4" />

          {shown.length === 0 ? (
            <div className="rounded-2xl border border-black/5 bg-white p-14 text-center">
              <Backpack className="w-12 h-12 mx-auto mb-3 text-text-subtle" />
              <p className="text-sm font-extrabold text-text-strong mb-1">توری با این فیلترها پیدا نشد</p>
              <p className="text-xs text-text-muted mb-5">محدوده قیمت یا امکانات را بازتر کنید.</p>
              <button onClick={clearAll} className="px-5 py-2.5 rounded-xl text-white text-xs font-black" style={{ background: th.a }}>پاک کردن همه فیلترها</button>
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
              <button onClick={() => setVisible((v) => v + PAGE)} className="px-6 py-3 rounded-xl border border-black/10 bg-white text-sm font-bold text-text-strong hover:shadow-md transition">
                نمایش بیشتر ({faDigits(filtered.length - visible)} مورد دیگر)
              </button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {cmpTours.length > 0 && (
          <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[900] flex items-center gap-3 rounded-2xl bg-white shadow-2xl border border-black/5 px-4 py-3">
            <Scale className="w-4 h-4" style={{ color: th.a }} />
            <div className="flex -space-x-2">
              {cmpTours.map((t) => { const im = extractTourImages(t.images)[0]; return (
                <div key={t.id} className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-white bg-bg-sec">
                  {im ? <Image src={im} alt={t.title} fill unoptimized sizes="36px" className="object-cover" /> : null}
                </div>); })}
            </div>
            <span className="text-xs font-bold text-text-strong">{faDigits(cmpTours.length)} تور انتخاب شد</span>
            <button onClick={() => setShowCmp(true)} className="px-4 py-2 rounded-xl text-white text-xs font-black" style={{ background: th.a }}>مقایسه</button>
            <button onClick={() => setCmp([])} className="w-8 h-8 rounded-lg grid place-items-center text-slate-500 hover:bg-bg-sec"><X className="w-4 h-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            className="fixed bottom-4 right-4 z-[990] flex items-center gap-3 rounded-xl bg-slate-900 text-white px-4 py-3 shadow-2xl text-xs font-bold">
            {toast.msg}
            {toast.undo && <button onClick={() => { toast.undo?.(); setToast(null); }} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25"><Undo2 className="w-3 h-3" />بازگردانی</button>}
          </motion.div>
        )}
      </AnimatePresence>

      <QuickView tour={quick} onClose={() => setQuick(null)} />
      {showCmp && <CompareModal tours={cmpTours} onClose={() => setShowCmp(false)} onRemove={(id) => setCmp((p) => p.filter((x) => x !== id))} />}
      <MobileFilterSheet open={mobile} onClose={() => setMobile(false)} resultCount={filtered.length} resultLabel="نمایش نتایج">{sidebar}</MobileFilterSheet>
    </div>
  );
}
