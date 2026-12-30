"use client";

import { ListingLayout, EmptyState } from "@/components/shared/listing";
import { VisaCard } from "@/components/shared/cards";
import { useVisaFilters } from "./hooks/useVisaFilters";
import VisaToolbar from "./sections/VisaToolbar";
import type { VisasData } from "@/types/visa";

/**
 * صفحه لیستینگ ویزا — بدون سایدبار
 * جستجو + مرتب‌سازی + تب دسته‌بندی همگی در تولبارِ بالای کارت‌ها
 */
export default function VisasPage({ data }: { data: VisasData }) {
  const { filters, setFilters, sortBy, handleSortChange, filteredVisas } =
    useVisaFilters(data.visas);

  const activeCategory = filters.categories[0] ?? "";

  return (
    <ListingLayout
      toolbar={
        <VisaToolbar
          filteredCount={filteredVisas.length}
          totalCount={data.visas.length}
          query={filters.search}
          onQueryChange={(q) => setFilters({ ...filters, search: q })}
          sortBy={sortBy}
          onSortChange={handleSortChange}
          categories={data.categories}
          activeCategory={activeCategory}
          onCategoryChange={(slug) =>
            setFilters({ ...filters, categories: slug ? [slug] : [] })
          }
        />
      }
      sidebar={null}
      results={
        filteredVisas.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {filteredVisas.map((v) => (
              <VisaCard
                key={v.id}
                slug={v.slug}
                title={v.title}
                image={v.image}
                category={v.category ?? undefined}
                price_min={v.price_min}
                currency={v.currency}
                issue={v.issue ?? undefined}
                className="w-full"
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="ویزایی یافت نشد"
            message="عبارت جستجو یا دسته‌بندی انتخابی را تغییر دهید"
          />
        )
      }
    />
  );
}
