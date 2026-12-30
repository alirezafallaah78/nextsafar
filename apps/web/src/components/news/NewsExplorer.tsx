"use client";
import Select from "@/components/ui/Select";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, X, ChevronDown, RotateCcw } from "lucide-react";
import PostCard from "@/components/shared/cards/PostCard";
import PaginationControls from "@/components/shared/listing/PaginationControls";
import EmptyState from "@/components/shared/listing/EmptyState";
import NewsFeaturedZone from "./NewsFeaturedZone";
import { mapWpNews, faNewsDate, NEWS_PER_PAGE } from "@/lib/news";
import type { NewsCategory, NewsPost } from "@/lib/news";
import { faDigits } from "@/lib/api/hotels";

interface Props {
  initialItems: NewsPost[];
  initialTotal: number;
  categories: NewsCategory[];
  activeCategory?: NewsCategory | null;
}

/* گرید اخبار: موبایل ۱ / sm ۲ / md ۳ / lg+ ۴ */
const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 md:gap-5";

export default function NewsExplorer({ initialItems, initialTotal, categories, activeCategory = null }: Props) {
  const [items, setItems] = useState<NewsPost[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [order, setOrder] = useState<"desc" | "asc">("desc");
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const firstRun = useRef(true);

  /* دیبانس جستجو */
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 450);
    return () => clearTimeout(t);
  }, [query]);

  async function fetchPage(p: number, opts: { search?: string; order?: "desc" | "asc" } = {}) {
    const q = new URLSearchParams({
      _embed: "1",
      per_page: String(NEWS_PER_PAGE),
      page: String(p),
      orderby: "date",
      order: opts.order ?? order,
    });
    if (activeCategory) q.set("travelnews_category", String(activeCategory.id));
    if (opts.search) q.set("search", opts.search);

    const res = await fetch(`/api/wp/wp/v2/travelnews?${q}`);
    if (!res.ok) throw new Error("fetch failed");
    const raw = await res.json();
    const t = Number(res.headers.get("x-wp-total") ?? (Array.isArray(raw) ? raw.length : 0));
    return {
      items: (Array.isArray(raw) ? raw : []).map(mapWpNews),
      total: Number.isFinite(t) ? t : 0,
    };
  }

  /* جستجو / مرتب‌سازی → فچ مجدد از صفحه ۱ (سمت WP) */
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    let alive = true;
    setLoading(true); setFailed(false);
    fetchPage(1, { search: debounced, order })
      .then((r) => { if (!alive) return; setItems(r.items); setTotal(r.total); setPage(1); })
      .catch(() => { if (alive) setFailed(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, order]);

  const loadMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true); setFailed(false);
    try {
      const r = await fetchPage(page + 1, { search: debounced, order });
      setItems((prev) => [...prev, ...r.items]);
      setTotal(r.total);
      setPage((p) => p + 1);
    } catch { setFailed(true); }
    finally { setLoadingMore(false); }
  };

  const showAll = async () => {
    let p = page, acc = [...items], t = total, guard = 0;
    setLoadingMore(true);
    try {
      while (acc.length < t && guard < 8) {
        const r = await fetchPage(p + 1, { search: debounced, order });
        if (!r.items.length) break;
        acc = [...acc, ...r.items]; t = r.total; p += 1; guard += 1;
      }
      setItems(acc); setTotal(t); setPage(p);
    } catch { setFailed(true); }
    finally { setLoadingMore(false); }
  };

  const showLess = () => {
    firstRun.current = true;
    setQuery(""); setDebounced(""); setOrder("desc");
    setItems(initialItems); setTotal(initialTotal); setPage(1);
  };

  const retry = () => {
    setLoading(true); setFailed(false);
    fetchPage(1, { search: debounced, order })
      .then((r) => { setItems(r.items); setTotal(r.total); setPage(1); })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  };

  const showFeatured = !debounced && order === "desc" && items.length >= 3;
  const featured = showFeatured ? items.slice(0, 5) : [];
  const gridItems = showFeatured ? items.slice(5) : items;

  return (
    <div className="space-y-6 md:space-y-8">
      {/* ═══ چیپس دسته‌بندی — اسکرول افقی در موبایل ═══ */}
      <div className="flex gap-2 overflow-x-auto pb-1 ns-tablist-scroll scrollbar-hide" aria-label="دسته‌بندی اخبار">
        <Link href="/magazine/news" className={`ns-chip shrink-0 whitespace-nowrap ${!activeCategory ? "ns-chip-active" : ""}`}>
          همه اخبار
        </Link>
        {categories.map((c) => {
          const active = activeCategory?.id === c.id;
          return (
            <Link key={c.id} href={`/magazine/news/category/${c.slug}`}
              className={`ns-chip shrink-0 whitespace-nowrap ${active ? "ns-chip-active" : ""}`}>
              {c.name}
              <span className={`text-[10px] font-bold tabular-nums ${active ? "text-white/80" : "text-text-subtle"}`}>
                {faDigits(c.count)}
              </span>
            </Link>
          );
        })}
      </div>

      {/* ═══ صفحه یک ═══ */}
      {showFeatured && !loading && <NewsFeaturedZone posts={featured} />}

      {/* ═══ نوار ابزار — موبایل: عمودی / جستجوی تمام‌عرض ═══ */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        <h2 className="ns-section-title !mb-0 shrink-0">
          {activeCategory ? `اخبار ${activeCategory.name}` : "همه اخبار"}
          <span className="ms-2 text-xs font-normal text-text-muted">({faDigits(total)} خبر)</span>
        </h2>
        <div className="flex items-center gap-2 w-full sm:w-auto sm:ms-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-text-subtle absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در اخبار…"
              enterKeyHint="search"
              className="ns-input !py-2.5 ps-9 pe-8 w-full sm:!w-52 md:!w-64 !text-xs"
              aria-label="جستجو در اخبار"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="پاک کردن جستجو"
                className="absolute end-2 top-1/2 -translate-y-1/2 text-text-subtle hover:text-danger transition">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="relative shrink-0">
            <Select
              value={order}
              onChange={(e) => setOrder(e.target.value as "desc" | "asc")}
              aria-label="مرتب‌سازی اخبار"
              className="appearance-none pe-8 ps-3 py-2.5 rounded-md border border-border bg-white text-xs font-bold text-text-strong hover:border-primary transition cursor-pointer focus:outline-none focus:border-primary"
            >
              <option value="desc">جدیدترین</option>
              <option value="asc">قدیمی‌ترین</option>
            </Select>
            
          </div>
        </div>
      </div>

      {/* ═══ نتایج — گرید ۴تایی دسکتاپ ═══ */}
      {loading ? (
        <div className={GRID}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-white overflow-hidden animate-pulse">
              <div className="aspect-[16/10] bg-bg-sec" />
              <div className="p-4 space-y-2">
                <div className="h-3.5 w-3/4 rounded bg-bg-sec" />
                <div className="h-3 w-full rounded bg-bg-sec" />
                <div className="h-3 w-1/2 rounded bg-bg-sec" />
              </div>
            </div>
          ))}
        </div>
      ) : failed ? (
        <div className="rounded-lg border border-danger/30 bg-danger/5 p-5 text-center">
          <p className="text-sm font-bold text-danger mb-3">دریافت اخبار ناموفق بود.</p>
          <button onClick={retry} className="ns-btn ns-btn-sm ns-btn-outline">
            <RotateCcw className="w-4 h-4" /> تلاش مجدد
          </button>
        </div>
      ) : gridItems.length === 0 && featured.length === 0 ? (
        <EmptyState
          title="خبری پیدا نشد"
          message={debounced ? `برای «${debounced}» نتیجه‌ای نداریم؛ عبارت دیگری را امتحان کنید.` : "فعلاً خبری در این دسته منتشر نشده است."}
        />
      ) : (
        <div className={GRID}>
          {gridItems.map((n) => (
            <PostCard
              key={n.id}
              slug={n.slug}
              href={`/magazine/news/${n.slug}`}
              title={n.title}
              excerpt={n.excerpt}
              image={n.image}
              category={n.category?.name ?? ""}
              date={n.date ? faNewsDate(n.date) : undefined}
              readTime={n.readTime}
              className="w-full"
            />
          ))}
        </div>
      )}

      {/* ═══ صفحه‌بندی ═══ */}
      {!loading && total > 0 && items.length > 0 && (
        <PaginationControls
          hasMore={items.length < total}
          visibleCount={items.length}
          totalCount={total}
          remainingCount={Math.max(0, total - items.length)}
          allShown={items.length >= total}
          itemLabel="خبر"
          onLoadMore={loadMore}
          onShowAll={showAll}
          onShowLess={showLess}
        />
      )}
      {loadingMore && <p className="text-center text-xs text-text-muted">در حال دریافت اخبار بیشتر…</p>}
    </div>
  );
}
