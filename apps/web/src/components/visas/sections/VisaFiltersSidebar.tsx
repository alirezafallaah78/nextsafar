"use client";
import CategoryFiltersSidebar, { type FilterConfig } from "@/components/shared/filters/CategoryFiltersSidebar";
import type { VisaFiltersState } from "../constants";
import type { VisaCategory } from "@/types/visa";

interface Props { filters: VisaFiltersState; onChange: (f: VisaFiltersState) => void; categories: VisaCategory[]; totalCount: number; filteredCount: number; compact?: boolean; }

export default function VisaFiltersSidebar({ filters, onChange, categories, totalCount, filteredCount, compact = false }: Props) {
  const config: FilterConfig[] = [
    { type: "search", stateKey: "search", label: "جستجو", placeholder: "کشور یا نوع ویزا..." },
  ];
  if (categories.length) {
    config.push({ type: "chips", stateKey: "categories", title: "دسته‌بندی ویزا", columns: 2, unitLabel: "ویزا", options: categories.map((c) => ({ id: c.slug, label: c.name, count: c.count })) });
  }
  return <CategoryFiltersSidebar filters={filters} onChange={onChange} filterConfig={config} totalCount={totalCount} filteredCount={filteredCount} compact={compact} />;
}
