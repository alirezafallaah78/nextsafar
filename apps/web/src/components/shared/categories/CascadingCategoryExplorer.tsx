// src/components/shared/categories/CascadingCategoryExplorer.tsx
"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Building2, MapPin, ChevronLeft, ChevronRight } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";

export interface CategoryLevel2 { id: number; parent_id: number; name: string; slug: string; image: string }
export interface CategoryLevel3 { id: number; parent_id: number; name: string; slug: string; image: string; count: number }

export interface CascadingCategoryExplorerProps {
  title?: string;
  subtitle?: string;
  subLevels: CategoryLevel2[];      // کشورها
  subSubLevels: CategoryLevel3[];   // شهرها
  initialLevel2Id?: number;
  /** یک فایل یا چند فرمت (webm + mp4 fallback) */
  videoSrc?: string | string[];
  videoPoster?: string;
  basePath?: string;
  basePathByLevel?: { level2?: string; level3?: string };
  level2Label?: string;
  level3Label?: string;
  className?: string;
  /** فقط شهرها (صفحه کشور) — ردیف کشور پنهان */
  citiesOnly?: boolean;
}

/* ═══ تشخیص MIME ویدیو از پسوند (webm/mp4/ogg/mov) ═══ */
function videoMime(src: string): string | undefined {
  const ext = src.split("?")[0].split(".").pop()?.toLowerCase();
  switch (ext) {
    case "webm": return "video/webm";
    case "mp4": case "m4v": return "video/mp4";
    case "ogv": case "ogg": return "video/ogg";
    case "mov": return "video/quicktime";
    default: return undefined;
  }
}

/* ═══ Carousel با اسکرول افقی واقعی + دکمه‌های قبلی/بعدی (RTL-aware) ═══ */
function Carousel({ children, scrollerClassName, label }: { children: React.ReactNode; scrollerClassName?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft);
    setCanPrev(pos > 2);
    setCanNext(max > 2 && pos < max - 2);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollLeft = 0;
    update();
    const onScroll = () => update();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", update);
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", update);
      ro.disconnect();
    };
  }, [update, children]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 2) return;
      const pos = Math.abs(el.scrollLeft);
      const towardEnd = e.deltaY > 0;
      if ((towardEnd && pos >= max - 2) || (!towardEnd && pos <= 2)) return;
      e.preventDefault();
      const rtl = getComputedStyle(el).direction === "rtl";
      el.scrollLeft += (rtl ? -1 : 1) * e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const scrollByPage = useCallback((dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const sign = rtl ? -1 : 1;
    el.scrollBy({ left: sign * dir * el.clientWidth * 0.85, behavior: "smooth" });
  }, []);

  const btnBase =
    "absolute top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 backdrop-blur border border-border shadow-md flex items-center justify-center text-text-strong hover:bg-white hover:text-primary transition-opacity duration-200 opacity-100 lg:opacity-0 lg:group-hover/car:opacity-100 focus-visible:opacity-100";

  return (
    <div className="relative group/car w-full min-w-0">
      <div ref={ref} role="list" aria-label={label} className={`${scrollerClassName ?? ""} min-w-0 w-full`}>
        {children}
      </div>
      {canPrev && (
        <button type="button" onClick={() => scrollByPage(-1)} aria-label="قبلی" className={`${btnBase} start-1`}>
          <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
      )}
      {canNext && (
        <button type="button" onClick={() => scrollByPage(1)} aria-label="بعدی" className={`${btnBase} end-1`}>
          <ChevronRight className="w-5 h-5 rtl:rotate-180" />
        </button>
      )}
    </div>
  );
}

export default function CascadingCategoryExplorer({
  title = "دسته‌بندی‌ها",
  subtitle = "کشور و شهر مورد نظر خود را انتخاب کنید",
  subLevels,
  subSubLevels,
  initialLevel2Id,
  videoSrc,
  videoPoster,
  basePath = "/category",
  basePathByLevel,
  level2Label = "کشور",
  level3Label = "شهر",
  className = "",
  citiesOnly = false,
}: CascadingCategoryExplorerProps) {
  const [selectedLevel2, setSelectedLevel2] = useState<number>(initialLevel2Id ?? subLevels[0]?.id ?? 0);
  const [isMobile, setIsMobile] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const videoSources = useMemo(
    () => (Array.isArray(videoSrc) ? videoSrc : videoSrc ? [videoSrc] : []),
    [videoSrc],
  );
  const hasMedia = videoSources.length > 0 || !!videoPoster;

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  /* اگر کشور انتخاب‌شده دیگر وجود نداشت، اولی را انتخاب کن */
  useEffect(() => {
    if (!subLevels.some((c) => c.id === selectedLevel2)) {
      setSelectedLevel2(subLevels[0]?.id ?? 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subLevels]);

  const handleLevel2Select = useCallback((level: CategoryLevel2) => setSelectedLevel2(level.id), []);

  const selectedLevel2Name = useMemo(() => subLevels.find((c) => c.id === selectedLevel2)?.name ?? "", [subLevels, selectedLevel2]);
  const selectedLevel2Slug = useMemo(() => subLevels.find((c) => c.id === selectedLevel2)?.slug ?? "", [subLevels, selectedLevel2]);
  const filteredLevel3 = useMemo(() => subSubLevels.filter((c) => c.parent_id === selectedLevel2), [subSubLevels, selectedLevel2]);

  const countryPath = basePathByLevel?.level2 || basePath;

  return (
    <section className={`ns-container pb-8${className}`}>
      <div className="flex items-center justify-between gap-3 mb-5 md:mb-6">
        <div className="min-w-0">
          <h2 className="ns-section-title !mb-1">{title}</h2>
          <p className="text-xs md:text-sm text-text-muted">{subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5 lg:gap-6">
        {/* ═══ ویدیو / پوستر (هر فرمت: webm/mp4/… + تصویر webp) ═══ */}
        {!isMobile && hasMedia && (
          <div>
            <div className="relative aspect-square w-full h-full rounded-lg overflow-hidden bg-bg-sec border border-border">
              {videoSources.length > 0 && !videoError ? (
                <>
                  <video
                    poster={videoPoster}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    onError={() => setVideoError(true)}
                    className="w-full h-full object-cover"
                  >
                    {videoSources.map((s) => (
                      <source key={s} src={s} type={videoMime(s)} />
                    ))}
                  </video>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                </>
              ) : videoPoster ? (
                <Image src={videoPoster} alt="" fill sizes="320px" className="object-cover" />
              ) : null}
            </div>
          </div>
        )}

        <div className={`flex-1 min-w-0 ${hasMedia && !isMobile ? "order-1 lg:order-2" : ""} flex flex-col gap-4 lg:gap-5`}>
          {/* ═══ کشور — در حالت فقط‌شهری پنهان ═══ */}
          {!citiesOnly && (
            <div className="flex-shrink-0 min-w-0">
              <div className="flex items-center justify-between mb-0 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Building2 className="w-4 h-4 text-primary flex-shrink-0" />
                  <h3 className="text-base font-extrabold text-text-strong truncate">{level2Label}</h3>
                </div>
                <span className="text-xs text-text-muted font-bold flex-shrink-0">{faDigits(subLevels.length)} {level2Label}</span>
              </div>
              <div className="min-w-0">
                {subLevels.length > 0 ? (
                  <Carousel label={level2Label} scrollerClassName="flex gap-2 md:gap-3 overflow-x-auto scrollbar-hide scroll-smooth py-3 snap-x snap-proximity">
                    {subLevels.map((level) => (
                      <button
                        key={level.id}
                        onClick={() => handleLevel2Select(level)}
                        type="button"
                        className={`group relative w-[100px] md:w-[120px] aspect-square flex-shrink-0 rounded-lg overflow-hidden transition-all duration-300 snap-start cursor-pointer ${selectedLevel2 === level.id ? "ring-2 ring-primary" : "hover:shadow-md"}`}
                      >
                        <Image src={level.image} alt={level.name} fill sizes="120px" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                        {selectedLevel2 === level.id && (
                          <div className="absolute top-1.5 end-1.5 w-4 h-4 rounded-full bg-primary flex items-center justify-center z-10">
                            <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                          </div>
                        )}
                        <div className="absolute bottom-0 inset-x-0 p-1.5 text-white">
                          <h4 className="text-[11px] md:text-xs font-extrabold line-clamp-1 text-white">{level.name}</h4>
                        </div>
                      </button>
                    ))}
                  </Carousel>
                ) : (
                  <div className="p-4 rounded-xl bg-bg-sec border border-border text-center flex items-center justify-center h-[100px]">
                    <p className="text-xs text-text-muted">{level2Label}ی یافت نشد</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═══ شهر ═══ */}
          <div className="flex-1 min-h-0 min-w-0 flex flex-col">
            <div className="flex items-center justify-between mb-0 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
                <h3 className="text-base font-extrabold text-text-strong truncate">
                  {level3Label}
                  {!citiesOnly && selectedLevel2Name && <span className="ms-2 text-xs font-bold text-text-muted">در {selectedLevel2Name}</span>}
                </h3>
              </div>
              <span className="text-xs text-text-muted font-bold flex-shrink-0">{faDigits(filteredLevel3.length)} {level3Label}</span>
            </div>
            <div className="mt-3 flex-1 min-h-0 min-w-0">
              {filteredLevel3.length > 0 ? (
                <Carousel label={level3Label} scrollerClassName="flex gap-3 md:gap-4 overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-proximity">
                  {filteredLevel3.map((level) => (
                    <Link
                      key={level.id}
                      href={`${countryPath}/${selectedLevel2Slug}/${level.slug}`}
                      className="group relative w-[200px] md:w-[calc(25%-0.75rem)] aspect-[4/5] md:aspect-auto md:h-[240px] flex-shrink-0 rounded-lg overflow-hidden transition-all duration-300 snap-start hover:shadow-lg"
                    >
                      <Image src={level.image} alt={level.name} fill sizes="(max-width: 768px) 200px, 25vw" className="object-cover group-hover:scale-110 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <div className="absolute bottom-0 inset-x-0 p-3 text-white">
                        <h4 className="text-sm md:text-base font-extrabold mb-1 line-clamp-1 text-white">{level.name}</h4>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 text-[10px] md:text-xs text-white">
                            <MapPin className="w-3 h-3" />
                            <span>{faDigits(level.count)} مورد</span>
                          </div>
                          <ChevronLeft className="w-4 h-4 text-white rtl:rotate-180" />
                        </div>
                      </div>
                    </Link>
                  ))}
                </Carousel>
              ) : (
                <div className="flex items-center justify-center p-8 rounded-xl bg-bg-sec border border-border h-full">
                  <div className="text-center">
                    <MapPin className="w-10 h-10 text-text-subtle mx-auto mb-2" />
                    <p className="text-sm text-text-muted">{level3Label}ی برای این {level2Label} یافت نشد</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}