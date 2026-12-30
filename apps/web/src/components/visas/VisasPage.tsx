"use client";
import { useState } from "react";
import { ListingLayout, ListingToolbar, EmptyState, type SortOption } from "@/components/shared/listing";
import { VisaCard } from "@/components/shared/cards";
import { useVisaFilters } from "./hooks/useVisaFilters";
import VisaSidebar from "./sections/VisaSidebar";
import MobileVisaFilterSheet from "./sections/MobileVisaFilterSheet";
import { VISA_SORT_OPTIONS, type VisaSortKey } from "./constants";
import type { VisasData } from "@/types/visa";

export default function VisasPage({ data }: { data: VisasData }) {
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const { filters, setFilters, sortBy, handleSortChange, view, handleViewChange, filteredVisas, activeCount } = useVisaFilters(data.visas);
  return (
    <ListingLayout
      toolbar={
        <ListingToolbar filteredCount={filteredVisas.length} activeCount={activeCount} totalCount={data.visas.length}
          sortBy={sortBy} view={view} onSortChange={(s: SortOption) => handleSortChange(s as VisaSortKey)} onViewChange={handleViewChange}
          onMobileFilterClick={() => setMobileFilterOpen(true)} sortOptions={VISA_SORT_OPTIONS} showViewToggle={false} itemLabel="ویزا" />
      }
      sidebar={<VisaSidebar filters={filters} onChange={setFilters} categories={data.categories} totalCount={data.visas.length} filteredCount={filteredVisas.length} />}
      results={filteredVisas.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {filteredVisas.map((v) => (
            <VisaCard key={v.id} slug={v.slug} title={v.title} image={v.image} category={v.category ?? undefined} price_min={v.price_min} currency={v.currency} issue={v.issue ?? undefined} className="w-full" />
          ))}
        </div>
      ) : <EmptyState title="ویزایی یافت نشد" message="فیلترها یا جستجوی خود را تغییر دهید" />}
      mobileFilterSheet={<MobileVisaFilterSheet open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)} filters={filters} onChange={setFilters} categories={data.categories} filteredCount={filteredVisas.length} />}
    />
  );
}
