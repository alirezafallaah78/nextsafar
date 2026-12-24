"use client";
import { MobileFilterSheet } from "@/components/shared/filters";
import VisaFiltersSidebar from "./VisaFiltersSidebar";
import type { VisaFiltersState } from "../constants";
import type { VisaCategory } from "@/types/visa";
interface Props { open: boolean; onClose: () => void; filters: VisaFiltersState; onChange: (f: VisaFiltersState) => void; categories: VisaCategory[]; filteredCount: number; }
export default function MobileVisaFilterSheet({ open, onClose, filters, onChange, categories, filteredCount }: Props) {
  return (
    <MobileFilterSheet open={open} onClose={onClose} title="فیلترها" resultCount={filteredCount} resultLabel="ویزا">
      <VisaFiltersSidebar filters={filters} onChange={onChange} categories={categories} totalCount={0} filteredCount={filteredCount} compact />
    </MobileFilterSheet>
  );
}
