import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import type { Guide } from "@/types/guide";
import { sortGuides, DEFAULT_GUIDE_SORT, type GuideSortKey } from "../constants";

/**
 * فیلترهای مجله‌ای راهنمای سفر — فقط جستجوی زنده + مرتب‌سازی
 * بدون سایدبار/فیلتر پیچیده؛ همگام با URL (?q= &sort=)
 */
export function useGuideFilters(guides: Guide[]) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [sortBy, setSortBy] = useState<GuideSortKey>(
    (searchParams.get("sort") as GuideSortKey) || DEFAULT_GUIDE_SORT,
  );

  /* آخرین URLای که خودمان نوشته‌ایم — برای نادیده گرفتن اکوی تغییرات خودی */
  const lastSync = useRef<string | null>(null);

  /* تغییر بیرونی URL (دکمه back/forward یا لینک) → state را همگام کن */
  useEffect(() => {
    const qs = searchParams.toString();
    if (qs === lastSync.current) return;
    setQuery(searchParams.get("q") ?? "");
    setSortBy((searchParams.get("sort") as GuideSortKey) || DEFAULT_GUIDE_SORT);
  }, [searchParams]);

  const syncToURL = useCallback(
    (q: string, s: GuideSortKey) => {
      const p = new URLSearchParams(searchParams.toString());
      if (q) p.set("q", q); else p.delete("q");
      if (s !== DEFAULT_GUIDE_SORT) p.set("sort", s); else p.delete("sort");
      const qs = p.toString();
      lastSync.current = qs;
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  const handleQueryChange = useCallback(
    (q: string) => { setQuery(q); syncToURL(q, sortBy); },
    [sortBy, syncToURL],
  );

  const handleSortChange = useCallback(
    (s: GuideSortKey) => { setSortBy(s); syncToURL(query, s); },
    [query, syncToURL],
  );

  /* جستجوی زنده روی عنوان، خلاصه، کشور، شهر و برچسب */
  const filteredGuides = useMemo(() => {
    let result = guides;
    const q = query.trim().toLowerCase();
    if (q) {
      result = result.filter((g) =>
        [g.title, g.excerpt, g.country_name, g.city_name, g.category].some((v) =>
          (v ?? "").toLowerCase().includes(q),
        ),
      );
    }
    return sortGuides(result, sortBy);
  }, [guides, query, sortBy]);

  return { query, handleQueryChange, sortBy, handleSortChange, filteredGuides };
}
