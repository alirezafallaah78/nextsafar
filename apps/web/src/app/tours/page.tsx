import type { Metadata } from "next";
import Link from "next/link";
import { Backpack, CalendarDays, CalendarRange, FilterX, MapPin, Sparkles, Users, X } from "lucide-react";
import { CategoryHero, CategoryHeroInfo } from "@/components/shared/hero";
import ToursList from "@/components/tours/ToursList";
import { TourGridCard } from "@/components/tours/explorer/TourCard";
import { getTours, getTourTaxonomies } from "@/lib/api/tours";
import { activeTourDates } from "@/lib/pricing/tour-rates";
import type { ApiTour } from "@/types/tour";
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";
import { HERO_TABS, HERO_FALLBACK } from "@/lib/constants/hero-images";

const TOUR_HERO_IMAGE = HERO_TABS.tour?.images[0] ?? HERO_FALLBACK.images[0];

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const has = Boolean(sp.destination || sp.startDateFrom || sp.startDateTo || sp.passengers || sp.flex);
  return {
    title: "تورهای مسافرتی | سفر بعدی ایرانیان",
    description: "بهترین تورهای داخلی و خارجی با قیمت مناسب، راهنمای فارسی و برنامه روزانه کامل.",
    alternates: { canonical: "/tours" },
    robots: has ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title: "تورهای مسافرتی | سفر بعدی ایرانیان",
      description: "تورهای داخلی و خارجی با بهترین قیمت و خدمات کامل",
      images: [TOUR_HERO_IMAGE],
    },
  };
}

const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);
const isoOk = (s?: string) =>
  s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s).getTime()) ? s : undefined;
const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const DAY = 86400000;

interface DestNode { slug: string; name: string; tourCount?: number; children?: DestNode[] }

export default async function ToursPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const destination = first(sp.destination)?.trim() || undefined;
  const startDateFrom = isoOk(first(sp.startDateFrom));
  const startDateTo = isoOk(first(sp.startDateTo));
  const paxRaw = Number(first(sp.passengers));
  const passengers = Number.isInteger(paxRaw) && paxRaw >= 1 && paxRaw <= 20 ? paxRaw : undefined;
  const flexRaw = Number(first(sp.flex));
  const flex = flexRaw === 3 || flexRaw === 7 ? flexRaw : 0;
  const hasFilters = Boolean(destination || startDateFrom || startDateTo || passengers);

  /* پنجرهٔ مؤثر جستجو — با انعطاف تاریخی ±N روز */
  let qFrom = startDateFrom;
  let qTo = startDateTo;
  if (flex > 0 && (startDateFrom || startDateTo)) {
    const baseMs = new Date((startDateFrom ?? startDateTo)!).getTime();
    const endMs = startDateTo ? new Date(startDateTo).getTime() : baseMs;
    qFrom = isoDate(new Date(baseMs - flex * DAY));
    qTo = isoDate(new Date(endMs + flex * DAY));
  }

  const tours = await getTours({ limit: 100, destination, startDateFrom: qFrom, startDateTo: qTo, passengers });
  const now = Date.now();

  /* ساخت URL با حذف/افزودن پارامتر — برای چیپ‌های قابل‌حذف */
  const buildUrl = (overrides: Record<string, string | null>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const val = Array.isArray(v) ? v[0] : v;
      if (val != null && val !== "") p.set(k, val);
    }
    for (const [k, v] of Object.entries(overrides)) {
      if (v == null || v === "") p.delete(k);
      else p.set(k, v);
    }
    const s = p.toString();
    return s ? `/tours?${s}` : "/tours";
  };

  let destName: string | null = null;
  let popular: DestNode[] = [];
  if (hasFilters) {
    const tax = await getTourTaxonomies();
    const flat: DestNode[] = [];
    const walk = (nodes: DestNode[]) => { for (const n of nodes) { flat.push(n); if (n.children) walk(n.children); } };
    walk(tax.destinations as DestNode[]);
    if (destination) destName = flat.find((n) => n.slug === destination)?.name ?? null;
    if (tours.length === 0) {
      popular = flat
        .filter((n) => (n.tourCount ?? 0) > 0 && n.slug !== destination)
        .sort((a, b) => (b.tourCount ?? 0) - (a.tourCount ?? 0))
        .slice(0, 6);
    }
  }

  /* تورهای نزدیک — وقتی نتیجهٔ اصلی خالی است */
  let nearby: ApiTour[] = [];
  if (tours.length === 0 && hasFilters) {
    const candidates = await getTours({ limit: 50, destination });
    const target = startDateFrom ?? startDateTo;
    const targetMs = target ? new Date(target).getTime() : null;
    const prox = (t: ApiTour) => {
      const ds = activeTourDates(t, now);
      if (!ds.length) return Number.POSITIVE_INFINITY;
      if (targetMs == null) return new Date(ds[0].startDate).getTime();
      return Math.min(...ds.map((d) => Math.abs(new Date(d.startDate).getTime() - targetMs)));
    };
    nearby = candidates
      .filter((t) => activeTourDates(t, now).length > 0)
      .sort((a, b) => prox(a) - prox(b))
      .slice(0, 6);
  }

  const chipBase = "group inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-sec py-1.5 ps-3 pe-1.5 text-xs font-bold text-text-strong transition hover:border-primary/40";
  const chipX = "ms-0.5 grid h-5 w-5 place-items-center rounded-full text-text-subtle transition group-hover:bg-danger/10 group-hover:text-danger";

  return (
    <>
      <link rel="preload" as="image" href={TOUR_HERO_IMAGE} fetchPriority="high" />

      <CategoryHero
        image={TOUR_HERO_IMAGE}
        alt="تورهای مسافرتی داخلی و خارجی"
        srTitle="رزرو تورهای مسافرتی داخلی و خارجی - سفر بعدی ایرانیان"
      />

      <CategoryHeroInfo
        badge="تورهای مسافرتی"
        title="سفری بی‌دغدغه با تورهای منتخب ما"
        description="تورهای داخلی و خارجی با راهنمای مجرب، اقامتگاه‌های منتخب و برنامه‌ریزی دقیق روزانه. همین حالا تور مناسب خود را پیدا کنید."
        showFeatures={false}
      />

      <div className="ns-container py-5 md:py-12">
        {/* ═══ نوار فیلترهای جستجو — مدرن ═══ */}
        {hasFilters && (
          <div className="mb-5 rounded-xl border border-border bg-white p-3.5 shadow-sm md:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-text-strong">نتایج جستجو</span>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-black text-primary">
                  {faDigits(tours.length)} تور
                </span>
              </div>
              <Link
                href="/tours"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-text-muted transition hover:bg-danger/5 hover:text-danger"
              >
                <FilterX className="h-3.5 w-3.5" />
                پاک کردن همه
              </Link>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {destination && (
                <span className={chipBase}>
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {destName ?? destination}
                  <Link href={buildUrl({ destination: null })} aria-label="حذف مقصد" className={chipX}>
                    <X className="h-3 w-3" />
                  </Link>
                </span>
              )}
              {startDateFrom && (
                <span className={chipBase}>
                  <CalendarDays className="h-3.5 w-3.5 text-primary" />
                  از حرکت {formatJalaliDate(new Date(startDateFrom))}
                  <Link href={buildUrl({ startDateFrom: null, flex: null })} aria-label="حذف تاریخ شروع" className={chipX}>
                    <X className="h-3 w-3" />
                  </Link>
                </span>
              )}
              {startDateTo && (
                <span className={chipBase}>
                  <CalendarDays className="h-3.5 w-3.5 text-primary" />
                  تا حرکت {formatJalaliDate(new Date(startDateTo))}
                  <Link href={buildUrl({ startDateTo: null })} aria-label="حذف تاریخ پایان" className={chipX}>
                    <X className="h-3 w-3" />
                  </Link>
                </span>
              )}
              {passengers && (
                <span className={chipBase}>
                  <Users className="h-3.5 w-3.5 text-primary" />
                  {faDigits(passengers)} مسافر
                  <Link href={buildUrl({ passengers: null })} aria-label="حذف مسافر" className={chipX}>
                    <X className="h-3 w-3" />
                  </Link>
                </span>
              )}
              {flex > 0 && (
                <span className={chipBase}>
                  <CalendarRange className="h-3.5 w-3.5 text-primary" />
                  انعطاف ±{faDigits(flex)} روز
                  <Link href={buildUrl({ flex: null })} aria-label="حذف انعطاف تاریخ" className={chipX}>
                    <X className="h-3 w-3" />
                  </Link>
                </span>
              )}
            </div>

            {flex > 0 && (
              <p className="mt-2.5 text-[11px] text-text-muted">
                تاریخ‌ها با ±{faDigits(flex)} روز انعطاف جستجو شدند تا گزینه‌های بیشتری ببینید.
              </p>
            )}
          </div>
        )}

        {tours.length > 0 ? (
          <ToursList tours={tours} now={now} />
        ) : hasFilters ? (
          <div className="space-y-8">
            {/* ═══ حالت خالی ═══ */}
            <div className="rounded-xl border border-border bg-white py-10 text-center shadow-sm sm:py-12">
              <Backpack className="mx-auto mb-4 h-16 w-16 text-text-subtle" />
              <h2 className="mb-2 text-lg font-bold text-text-strong">توری با این شرایط پیدا نشد</h2>
              <p className="mx-auto mb-6 max-w-md text-sm text-text-muted">
                تورهای ما در مسیرهای منتخب برگزار می‌شوند. تاریخ را کمی منعطف کنید، مقصد دیگری ببینید،
                یا درخواست تور سفارشی ثبت کنید تا کارشناسان ما با شما تماس بگیرند.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {(startDateFrom || startDateTo) && flex < 7 && (
                  <Link href={buildUrl({ flex: flex === 0 ? "3" : "7" })} className="ns-btn ns-btn-primary h-11 px-6">
                    <CalendarRange className="h-4 w-4" />
                    جستجو با ±{faDigits(flex === 0 ? 3 : 7)} روز انعطاف
                  </Link>
                )}
                <Link href="/contact-us" className="ns-btn ns-btn-outline h-11 px-6">
                  درخواست تور سفارشی
                </Link>
                <Link href="/tours" className="ns-btn ns-btn-outline h-11 px-6">
                  مشاهده همه تورها
                </Link>
              </div>

              {popular.length > 0 && (
                <div className="mx-auto mt-7 max-w-2xl border-t border-border pt-6">
                  <p className="mb-3 flex items-center justify-center gap-1.5 text-xs font-bold text-text-muted">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    مقصدهای پرطرفدار ما
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {popular.map((n) => (
                      <Link
                        key={n.slug}
                        href={`/tours?destination=${n.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-sec px-3.5 py-1.5 text-xs font-bold text-text-strong transition hover:border-primary hover:bg-primary/5 hover:text-primary"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        {n.name}
                        <span className="text-[10px] font-medium text-text-subtle">{faDigits(n.tourCount ?? 0)} تور</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ═══ تورهای نزدیک — با همان کارت تور ═══ */}
            {nearby.length > 0 && (
              <section>
                <div className="mb-1 flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-primary" />
                  <h2 className="text-base font-extrabold text-text-strong">
                    {startDateFrom || startDateTo ? "تورهای نزدیک به تاریخ شما" : "تورهای موجود این مقصد"}
                  </h2>
                </div>
                <p className="mb-4 text-xs text-text-muted">
                  این تورها در تاریخ‌های دیگری برگزار می‌شوند — شاید برای شما مناسب باشند.
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {nearby.map((t, idx) => (
                    <TourGridCard key={t.id} t={t} now={now} i={idx} />
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="py-12 text-center sm:py-16">
            <Backpack className="mx-auto mb-4 h-16 w-16 text-text-subtle" />
            <h2 className="mb-2 text-lg font-bold text-text-strong">توری یافت نشد</h2>
            <p className="text-sm text-text-muted">
              در حال حاضر {faDigits(0)} تور فعال وجود دارد. به‌زودی تورهای جدید اضافه می‌شوند.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
