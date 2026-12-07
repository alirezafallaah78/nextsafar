/**
 * ListingSkeleton — fallback برای مرز Suspense صفحات لیستینگ
 * ساختار مشابه ListingLayout: toolbar + sidebar + grid کارت‌ها
 * بدون "use client" — روی سرور هم رندر می‌شود (prerender fallback)
 */
export default function ListingSkeleton() {
  return (
    <div className="ns-container py-8 md:py-12" aria-busy="true">
      <span className="sr-only">در حال بارگذاری لیست…</span>

      {/* Toolbar */}
      <div className="h-14 rounded-lg bg-bg-sec animate-pulse mb-4" />

      {/* Mobile filter chips */}
      <div className="flex gap-2 mb-4 lg:hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-9 w-24 rounded-full bg-bg-sec animate-pulse" />
        ))}
      </div>

      <div className="flex gap-6">
        {/* Sidebar — فقط دسکتاپ */}
        <div className="hidden lg:block w-[280px] shrink-0 space-y-3">
          <div className="h-10 rounded-lg bg-bg-sec animate-pulse" />
          <div className="h-64 rounded-lg bg-bg-sec animate-pulse" />
          <div className="h-40 rounded-lg bg-bg-sec animate-pulse" />
        </div>

        {/* Grid کارت‌ها */}
        <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border overflow-hidden">
              <div className="h-44 bg-bg-sec animate-pulse" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 w-3/4 rounded bg-bg-sec animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-bg-sec animate-pulse" />
                <div className="h-3 w-2/3 rounded bg-bg-sec animate-pulse" />
                <div className="h-8 w-full rounded bg-bg-sec animate-pulse mt-3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}