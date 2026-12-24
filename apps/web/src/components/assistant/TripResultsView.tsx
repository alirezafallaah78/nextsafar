"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ExternalLink, MapPin, Star } from "lucide-react";
import type { TripPlan } from "@/types/ai-trip";
import type { TripEntity } from "@/types/map";
import { formatNumber } from "@/lib/utils";
import { TYPE_FA } from "@/components/map/map-icons";
import { useFavorites } from "@/lib/favorites";
import ModalCloseButton from "@/components/shared/common/ModalCloseButton";
import FavoriteButton from "@/components/shared/common/FavoriteButton";
import CardDeleteButton from "@/components/shared/common/CardDeleteButton";
import TripMapPanel from "./TripMapPanel";

interface Props {
  plan: TripPlan;
  entities: TripEntity[];
  query?: string;
  hiddenSlugs: string[];
  onDelete: (slug: string) => void;
  onClose: () => void;
  /** موبایل: بازگشت به گفتگو (فلش بازگشت در هدر) */
  onBack?: () => void;
}

interface Row { e: TripEntity; num: number }
interface DayGroup { key: string; day: number | null; title: string; rows: Row[] }

/* ✅ همان کلید/سورس علاقه‌مندی کارت‌های هتل و مقصد → قلب‌ها همه‌جا سینک می‌شوند */
const FAV_SOURCE: Record<string, string> = {
  hotel: "hotels",
  destination: "destinations",
  tour: "tour",
  restaurant: "restaurants",
  airport: "airports",
  hospital: "hospitals",
};
function favKeyOf(e: TripEntity) {
  const source = FAV_SOURCE[e.type] ?? "places";
  return { source, key: `${source}-${e.id ?? e.slug}` };
}

export default function TripResultsView({
  plan, entities, query, hiddenSlugs, onDelete, onClose, onBack,
}: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const [tab, setTab] = useState<"list" | "map">("list");
  const { has, toggle } = useFavorites();

  const visible = useMemo(
    () => entities.filter((e) => !hiddenSlugs.includes(e.slug)),
    [entities, hiddenSlugs],
  );
  const withCoords = useMemo(
    () => visible.filter((e) => e.lat != null && e.lng != null),
    [visible],
  );

  /* ✅ گروه‌بندی روزبه‌روز — شماره‌ها سراسری و هماهنگ با نقشه */
  const groups = useMemo<DayGroup[]>(() => {
    const rows: Row[] = visible.map((e, i) => ({ e, num: i + 1 }));
    if (!(plan.days?.length ?? 0)) return [{ key: "all", day: null, title: "", rows }];

    const byDay = new Map<number, Row[]>();
    const noDay: Row[] = [];
    for (const r of rows) {
      const ds = (r.e.days ?? []).filter((d) => d > 0);
      if (!ds.length) { noDay.push(r); continue; }
      for (const d of ds) {
        if (!byDay.has(d)) byDay.set(d, []);
        byDay.get(d)!.push(r);
      }
    }
    const out: DayGroup[] = [...byDay.keys()].sort((a, b) => a - b).map((d) => ({
      key: `day-${d}`,
      day: d,
      title: plan.days.find((x) => x.day_number === d)?.title ?? "",
      rows: byDay.get(d)!,
    }));
    if (noDay.length) out.push({ key: "other", day: null, title: "", rows: noDay });
    return out;
  }, [visible, plan]);

  const renderCard = (e: TripEntity, num: number) => {
    const { source, key } = favKeyOf(e);
    const isFav = has(key);
    return (
      <div
        key={`${e.slug}-${num}`}
        onMouseEnter={() => setHover(e.slug)}
        onMouseLeave={() => setHover(null)}
        className={`relative flex gap-3 rounded-lg border p-3 transition ${
          hover === e.slug ? "border-primary/50 shadow-sm" : "border-border"
        }`}
      >
        {/* تصویر + علاقه‌مندی (کامپوننت مشترک سایت) */}
        <div className="relative shrink-0">
          <a href={e.url} target="_blank" rel="noopener noreferrer" className="block">
            {e.image ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={e.image}
                alt={e.title}
                className="w-[110px] h-[110px] sm:w-[180px] sm:h-[160px] rounded-lg object-cover"
              />
            ) : (
              <span className="w-[110px] h-[110px] sm:w-[180px] sm:h-[160px] rounded-lg bg-bg-sec flex items-center justify-center text-text-muted text-2xl">
                {TYPE_FA[e.type]?.[0] ?? "•"}
              </span>
            )}
          </a>
          <FavoriteButton
            active={isFav}
            size="sm"
            onToggle={() =>
              toggle(key, { source, title: e.title, image: e.image, url: e.url })
            }
            className="absolute top-2 start-2"
          />
        </div>

        {/* محتوا */}
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex items-start gap-2">
            <a href={e.url} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 group">
              <h4 className="text-sm leading-6 group-hover:text-primary transition">
                {formatNumber(num)}. {e.title}
              </h4>
            </a>
            <CardDeleteButton
              onClick={() => onDelete(e.slug)}
              ariaLabel="حذف از برنامه"
              title="حذف از برنامه"
            />
          </div>

          <div className="flex items-center flex-wrap gap-2 mt-1 text-[10px] text-text-muted">
            <span className="px-1.5 py-0.5 rounded-md bg-bg-sec font-bold">
              {TYPE_FA[e.type] ?? e.type}
            </span>
            {e.stars > 0 && <span className="text-amber-500 font-bold">{"★".repeat(e.stars)}</span>}
            {e.rating > 0 && (
              <span className="flex items-center gap-0.5 font-bold">
                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                {e.rating.toFixed(1)}
              </span>
            )}
            {(e.days?.length ?? 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-primary/10 text-primary font-bold">
                روز {e.days!.map((d) => formatNumber(d)).join("، ")}
              </span>
            )}
          </div>

          {e.excerpt && (
            <p className="text-[11px] text-text-muted leading-6 mt-2 line-clamp-3">{e.excerpt}</p>
          )}

          <div className="mt-auto pt-2">
            <a
              href={e.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary-dark"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              مشاهده در سایت
            </a>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-white pb-[env(safe-area-inset-bottom)]">
      {/* ═══ هدر — دسکتاپ تک‌خطی / موبایل دوخطی + فلش بازگشت ═══ */}
      <div className="flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-3 border-b border-divider bg-bg-sec/60">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="بازگشت به گفتگو"
            title="بازگشت به گفتگو"
            className="lg:hidden w-9 h-9 rounded-md bg-white hover:bg-primary/10 hover:text-primary flex items-center justify-center transition border border-border cursor-pointer shrink-0"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
        <div className="min-w-0 flex-1 flex flex-col md:flex-row md:items-center md:gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[10px] text-text-subtle shrink-0">نتایج برای</span>
            <h2 className="text-sm truncate min-w-0">{query ? `«${query}»` : plan.title}</h2>
          </div>
          <span className="hidden md:inline text-text-subtle shrink-0">•</span>
          <p className="text-[11px] text-text-muted shrink-0 mt-0.5 md:mt-0">
            {formatNumber(visible.length)} مکان
            {(plan.days?.length ?? 0) > 0 && <> • برنامه {formatNumber(plan.days!.length)} روزه</>}
          </p>
        </div>
        <ModalCloseButton onClick={onClose} ariaLabel="بستن نتایج" />
      </div>

      {/* ═══ تب موبایل/تبلت ═══ */}
      <div className="flex lg:hidden border-b border-divider">
        {(["list", "map"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 text-xs font-bold transition ${
              tab === t ? "text-primary border-b-2 border-primary" : "text-text-muted"
            }`}
          >
            {t === "list" ? "لیست مکان‌ها" : "نقشه"}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row gap-3 p-3">
        {/* ═══ لیست — گروه‌بندی روزبه‌روز با هدر چسبان ═══ */}
        <div
          className={`w-full lg:w-3/5 min-h-0 overflow-y-auto overscroll-contain pe-1 ${
            tab === "map" ? "hidden lg:block" : ""
          }`}
        >
          {visible.length === 0 && (
            <p className="text-xs text-text-muted text-center py-10">
              همه مکان‌ها از برنامه حذف شده‌اند
            </p>
          )}

          {groups.map((g) => (
            <section key={g.key} className="mb-5 last:mb-0">
              {g.day != null && (
                <div className="sticky top-0 z-10 flex items-center gap-2 mb-2 px-1 py-1.5 bg-white/95 backdrop-blur-sm">
                  <span className="w-7 h-7 rounded-lg bg-primary text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {formatNumber(g.day)}
                  </span>
                  <h3 className="text-xs font-bold text-text-strong truncate">
                    روز {formatNumber(g.day)}{g.title ? `: ${g.title}` : ""}
                  </h3>
                  <span className="ms-auto text-[10px] text-text-muted shrink-0">
                    {formatNumber(g.rows.length)} مکان
                  </span>
                </div>
              )}
              {g.key === "other" && (
                <h3 className="sticky top-0 z-10 text-xs font-bold text-text-muted mb-2 px-1 py-1.5 bg-white/95 backdrop-blur-sm">
                  سایر مکان‌ها (بدون روز مشخص)
                </h3>
              )}
              <div className="space-y-3">{g.rows.map(({ e, num }) => renderCard(e, num))}</div>
            </section>
          ))}
        </div>

        {/* ═══ نقشه — دسکتاپ ۲/۵ / موبایل تمام‌ارتفاع ═══ */}
        <div
          className={`w-full lg:w-2/5 relative flex-1 lg:flex-none min-h-[320px] lg:min-h-0 ${
            tab === "list" ? "hidden lg:block" : ""
          }`}
        >
          <div className="w-full h-full rounded-lg overflow-hidden border border-border shadow-sm bg-bg-sec">
            {withCoords.length > 0 ? (
              <TripMapPanel entities={visible} center={null} hover={hover} />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-text-muted">
                <span className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  مختصاتی یافت نشد
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
