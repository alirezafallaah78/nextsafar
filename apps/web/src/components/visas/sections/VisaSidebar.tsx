"use client";
import VisaFiltersSidebar from "./VisaFiltersSidebar";
import type { VisaFiltersState } from "../constants";
import type { VisaCategory } from "@/types/visa";
interface Props { filters: VisaFiltersState; onChange: (f: VisaFiltersState) => void; categories: VisaCategory[]; totalCount: number; filteredCount: number; }
export default function VisaSidebar({ filters, onChange, categories, totalCount, filteredCount }: Props) {
  return (
    <aside className="hidden w-72 flex-shrink-0 lg:block">
      <div className="sticky top-[calc(var(--ns-header-offset)+1rem)] space-y-4">
        <VisaFiltersSidebar filters={filters} onChange={onChange} categories={categories} totalCount={totalCount} filteredCount={filteredCount} />
      </div>
    </aside>
  );
}
