/**
 * SectionSkeletons — fallbackهای اختصاصی هر سکشن صفحه اصلی
 * ساختار هر اسکلتون آینه‌ی سکشن واقعی است تا CLS حداقلی بماند.
 * Server-safe (بدون "use client") — در prerender هم رندر می‌شود.
 */

function Bone({ className = "" }: { className?: string }) {
  return <div className={`ns-shimmer rounded-md ${className}`} aria-hidden="true" />;
}

function Shell({
  children,
  className = "",
  label,
}: {
  children: React.ReactNode;
  className?: string;
  label: string;
}) {
  return (
    <section className={`ns-container py-8 md:py-12 ${className}`} aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </section>
  );
}

function HeaderBone({ subtitle = true }: { subtitle?: boolean }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div className="flex items-start gap-3">
        <span className="mt-1 h-6 w-1 rounded-full bg-primary/25" aria-hidden="true" />
        <div className="space-y-2">
          <Bone className="h-6 w-40 md:w-52" />
          {subtitle && <Bone className="h-3.5 w-64 md:w-80" />}
        </div>
      </div>
      <Bone className="hidden h-4 w-16 sm:block" />
    </div>
  );
}

function CardBone({ img = "h-36" }: { img?: string }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-white">
      <Bone className={`${img} w-full rounded-none`} />
      <div className="space-y-2.5 p-3">
        <Bone className="h-4 w-3/4" />
        <Bone className="h-3 w-1/2" />
        <div className="flex items-center justify-between pt-1">
          <Bone className="h-5 w-20" />
          <Bone className="h-8 w-8 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/* ═══ نوار آمار — آینه‌ی StatsBar ═══ */
export function StatsBarSkeleton() {
  return (
    <Shell label="در حال بارگذاری آمار سایت">
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-px bg-border rounded-lg md:rounded-[16px] overflow-hidden border border-border shadow-sm">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white p-3 md:p-6 text-center">
            <Bone className="mx-auto mb-2 h-5 w-5 rounded-full" />
            <Bone className="mx-auto mb-2 h-6 w-12 md:h-7 md:w-16" />
            <Bone className="mx-auto h-3 w-16 md:w-20" />
          </div>
        ))}
      </div>
    </Shell>
  );
}

/* ═══ استوری مقاصد — دایره‌های افقی ═══ */
export function DestinationStoriesSkeleton() {
  return (
    <Shell label="در حال بارگذاری استوری مقاصد">
      <HeaderBone subtitle={false} />
      <div className="flex gap-4 md:gap-6 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex shrink-0 flex-col items-center gap-2">
            <Bone className="h-16 w-16 rounded-full md:h-20 md:w-20" />
            <Bone className="h-3 w-14" />
          </div>
        ))}
      </div>
    </Shell>
  );
}

/* ═══ داغ‌ترین‌ها — چیپ‌ها + گرید کارت ═══ */
export function TrendingNowSkeleton() {
  return (
    <Shell label="در حال بارگذاری داغ‌ترین‌ها">
      <HeaderBone />
      <div className="mb-4 flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <Bone key={i} className="h-8 w-20 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <CardBone key={i} />
        ))}
      </div>
    </Shell>
  );
}

/* ═══ هتل‌های برگزیده ═══ */
export function FeaturedHotelsSkeleton() {
  return (
    <Shell label="در حال بارگذاری هتل‌های برگزیده">
      <HeaderBone />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-lg border border-border bg-white">
            <Bone className="h-40 w-full rounded-none" />
            <div className="space-y-2.5 p-3">
              <Bone className="h-4 w-3/4" />
              <Bone className="h-3 w-1/2" />
              <div className="flex gap-1 pt-0.5">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Bone key={s} className="h-3.5 w-3.5 rounded-sm" />
                ))}
              </div>
              <div className="flex items-center justify-between pt-1">
                <Bone className="h-5 w-24" />
                <Bone className="h-8 w-8 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}

/* ═══ شهرهای پرطرفدار — کاشی‌های شهری ═══ */
export function CollectionsSkeleton() {
  return (
    <Shell label="در حال بارگذاری شهرهای پرطرفدار">
      <HeaderBone />
      <div className="flex gap-3 md:gap-4 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="relative h-44 w-36 shrink-0 overflow-hidden rounded-xl md:w-44">
            <Bone className="absolute inset-0 rounded-none" />
            <div className="absolute inset-x-0 bottom-0 space-y-1.5 p-3">
              <Bone className="h-4 w-20" />
              <Bone className="h-3 w-12" />
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}

/* ═══ خدمات ویزا — پس‌زمینه‌ی سکشن واقعی ═══ */
export function VisaSectionSkeleton() {
  return (
    <section className="py-10 md:py-14 bg-bg-sec/60" aria-busy="true">
      <div className="ns-container">
        <span className="sr-only">در حال بارگذاری خدمات ویزا</span>
        <HeaderBone />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border bg-white p-4">
              <div className="mb-3 flex items-center gap-3">
                <Bone className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Bone className="h-4 w-24" />
                  <Bone className="h-3 w-16" />
                </div>
              </div>
              <Bone className="mb-2 h-3 w-full" />
              <Bone className="mb-4 h-3 w-2/3" />
              <div className="flex items-center justify-between border-t border-border pt-3">
                <Bone className="h-6 w-20" />
                <Bone className="h-9 w-20 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══ مجله + اخبار — کارت ویژه + دو ستون لیست ═══ */
export function MagazineSkeleton() {
  return (
    <Shell label="در حال بارگذاری مجله و اخبار">
      <HeaderBone />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="overflow-hidden rounded-lg border border-border bg-white">
          <Bone className="h-52 w-full rounded-none" />
          <div className="space-y-2.5 p-4">
            <Bone className="h-5 w-3/4" />
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-2/3" />
          </div>
        </div>
        {Array.from({ length: 2 }).map((_, col) => (
          <div key={col} className="space-y-3">
            {Array.from({ length: 4 }).map((_, row) => (
              <div key={row} className="flex gap-3 rounded-lg border border-border bg-white p-3">
                <Bone className="h-16 w-16 shrink-0 rounded-md" />
                <div className="flex-1 space-y-2 py-1">
                  <Bone className="h-4 w-full" />
                  <Bone className="h-3 w-2/3" />
                  <Bone className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Shell>
  );
}