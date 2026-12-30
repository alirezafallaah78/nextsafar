import { useState, useMemo, useCallback } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import type { Visa } from "@/types/visa";
import type { VisaFiltersState, VisaSortKey, ViewMode } from "../constants";
import { sortVisas } from "../constants";

export function useVisaFilters(visas: Visa[]) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const initialFilters: VisaFiltersState = useMemo(() => {
    const search = searchParams.get("q") || "";
    const cat = searchParams.get("cat");
    return { search, categories: cat ? cat.split(",").filter(Boolean) : [] };
  }, [searchParams]);

  const [filters, setFiltersState] = useState<VisaFiltersState>(initialFilters);
  const [sortBy, setSortBy] = useState<VisaSortKey>((searchParams.get("sort") as VisaSortKey) || "popular");
  const [view, setView] = useState<ViewMode>((searchParams.get("view") as ViewMode) || "grid");

  const syncToURL = useCallback((f: VisaFiltersState, s: VisaSortKey, v: ViewMode) => {
    const p = new URLSearchParams(searchParams.toString());
    if (f.search) p.set("q", f.search); else p.delete("q");
    if (f.categories.length) p.set("cat", f.categories.join(",")); else p.delete("cat");
    p.set("sort", s); p.set("view", v);
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  }, [searchParams, router, pathname]);

  const setFilters = useCallback((f: VisaFiltersState) => { setFiltersState(f); syncToURL(f, sortBy, view); }, [sortBy, view, syncToURL]);
  const handleSortChange = useCallback((s: VisaSortKey) => { setSortBy(s); syncToURL(filters, s, view); }, [filters, view, syncToURL]);
  const handleViewChange = useCallback((v: ViewMode) => { setView(v); syncToURL(filters, sortBy, v); }, [filters, sortBy, syncToURL]);

  const filteredVisas = useMemo(() => {
    let r = [...visas];
    if (filters.search) { const q = filters.search.toLowerCase(); r = r.filter((v) => v.title.toLowerCase().includes(q) || (v.category?.toLowerCase().includes(q) ?? false)); }
    if (filters.categories.length) r = r.filter((v) => v.categorySlug && filters.categories.includes(v.categorySlug));
    return sortVisas(r, sortBy);
  }, [visas, filters, sortBy]);

  const activeCount = filters.categories.length + (filters.search ? 1 : 0);
  return { filters, setFilters, sortBy, handleSortChange, view, handleViewChange, filteredVisas, activeCount };
}
