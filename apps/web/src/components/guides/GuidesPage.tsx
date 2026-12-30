"use client";

import { ListingLayout, ListingResults } from "@/components/shared/listing";
import PostCard from "@/components/shared/cards/PostCard";
import { useGuideFilters } from "./hooks/useGuideFilters";
import GuideToolbar from "./sections/GuideToolbar";
import CategoryDescription from "@/components/shared/common/CategoryDescription";
import { faNewsDate } from "@/lib/news";
import type { Guide, GuidesData } from "@/types/guide";

/**
 * لیستینگ مجله‌ای راهنمای سفر — بدون سایدبار/فیلتر/نقشه
 * تولبار (شمارنده + جستجوی زنده + مرتب‌سازی) + گرید ۴ستونه PostCard
 */
export default function GuidesPage({ data, categoryDescription }: { data: GuidesData; categoryDescription?: string }) {
  const { query, handleQueryChange, sortBy, handleSortChange, filteredGuides } =
    useGuideFilters(data.guides);

  return (
    <ListingLayout
      toolbar={
        <GuideToolbar
          filteredCount={filteredGuides.length}
          totalCount={data.guides.length}
          query={query}
          onQueryChange={handleQueryChange}
          sortBy={sortBy}
          onSortChange={handleSortChange}
        />
      }
      sidebar={null}
      results={
        <ListingResults<Guide>
          items={filteredGuides}
          view="grid"
          itemLabel="راهنما"
          getKey={(g) => g.id}
          gridPageSize={12}
          gridClassName="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5"
          renderCard={(g) => (
            <PostCard
              slug={g.slug}
              title={g.title}
              excerpt={g.excerpt}
              image={g.image}
              category={g.city_name || g.country_name || ""}
              readTime={g.readTime}
              date={g.date ? faNewsDate(g.date) : undefined}
              className="w-full"
            />
          )}
          emptyTitle="راهنمایی با این جستجو پیدا نشد"
          emptyMessage="عبارت دیگری را امتحان کنید یا جستجو را پاک کنید"
        />
      }
      bottomSections={<CategoryDescription text={categoryDescription} />}
    />
  );
}
