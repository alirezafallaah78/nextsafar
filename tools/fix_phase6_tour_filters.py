#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Phase 6 — بازسازی کامل فیلترهای تور بر اساس داده‌ی واقعی + دکمه‌های آیکون‌دار مدرن"""
import pathlib, sys
ROOT = pathlib.Path.cwd()
if not (ROOT/"apps/web/src/components/shared/filters").is_dir(): sys.exit("❌ از ریشه‌ی ریپو اجرا کن")
def w(p, s):
    f = ROOT/p; f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(s.replace("@@CLIENT@@", '"use client";', 1), encoding="utf-8"); print("  ✅", p)

# ══════════════════════════ 1) TYPES ══════════════════════════
w("apps/web/src/components/shared/filters/types.ts", r'''import type { LucideIcon } from "lucide-react";

/* ═══ تایپ‌های عمومی فیلتر ═══ */
export interface FilterOption {
  id: string | number;
  label: string;
  icon?: LucideIcon;
  count?: number;
}

export interface FilterSectionProps {
  title?: string;
  icon?: React.ReactNode;
  badge?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export interface SearchFilterProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}

export interface StarRatingFilterProps {
  options: number[];
  selected: number[];
  onChange: (stars: number[]) => void;
}

export interface RatingOption { val: number; label: string }
export interface RatingFilterProps {
  options: RatingOption[];
  selected: number;
  onChange: (rating: number) => void;
}

export interface AmenitiesFilterProps {
  options: FilterOption[];
  selected: string[];
  onChange: (amenities: string[]) => void;
  columns?: 2 | 3;
}

export interface CheckboxGroupFilterProps {
  options: Array<string | FilterOption>;
  selected?: string[];
  onChange?: (selected: string[]) => void;
}

/* ═══ چیپ آیکون‌دار (مدرن) ═══ */
export interface ChipOption {
  id: string;
  label: string;
  icon?: LucideIcon;
  count?: number;
}
export interface IconChipFilterProps {
  options: ChipOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  columns?: 1 | 2 | 3;
  unitLabel?: string;
}

/* ═══ سگمنت (تک‌انتخابی) ═══ */
export interface SegmentOption {
  value: string;
  label: string;
  icon?: LucideIcon;
  count?: number;
}
export interface SegmentFilterProps {
  options: SegmentOption[];
  value: string;
  onChange: (value: string) => void;
}

/* ═══ سوییچ ═══ */
export interface ToggleFilterProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon?: LucideIcon;
  count?: number;
}

export interface FilterChip { key: string; label: string; onRemove: () => void }
export interface FilterChipsProps { chips: FilterChip[]; className?: string }

export interface MobileFilterSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  resultCount?: number;
  resultLabel?: string;
  children: React.ReactNode;
}

export interface DateRangeFilterProps {
  value: [Date | null, Date | null];
  onChange: (value: [Date | null, Date | null]) => void;
}
''')

# ══════════════════════════ 2) FilterSection ══════════════════════════
w("apps/web/src/components/shared/filters/FilterSection.tsx", r'''@@CLIENT@@
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import type { FilterSectionProps } from "./types";

export default function FilterSection({ title, icon, badge, defaultOpen = true, children }: FilterSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  if (!title) return <div className="py-2">{children}</div>;

  return (
    <div className="border-b border-border/70 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group flex w-full cursor-pointer items-center gap-2 py-3 text-right"
      >
        {icon && (
          <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${badge ? "bg-primary text-white" : "bg-primary-lightest text-primary group-hover:bg-primary-light"}`}>
            {icon}
          </span>
        )}
        <span className="flex-1 text-[13px] font-extrabold text-text-strong">{title}</span>
        {!!badge && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[12px] font-bold text-white">
            {faDigits(badge)}
          </span>
        )}
        <ChevronDown className={`h-4 w-4 shrink-0 text-text-muted transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="pb-4 pt-0.5">{children}</div>}
    </div>
  );
}
''')

# ══════════════════════════ 3) IconChipFilter ══════════════════════════
w("apps/web/src/components/shared/filters/IconChipFilter.tsx", r'''@@CLIENT@@
import { Check } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import type { IconChipFilterProps } from "./types";

/** دکمه‌های فیلتر مدرن: آیکون + برچسب + تعداد واقعی */
export default function IconChipFilter({ options, selected, onChange, columns = 2, unitLabel = "مورد" }: IconChipFilterProps) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  const grid = columns === 1 ? "grid-cols-1" : columns === 3 ? "grid-cols-3" : "grid-cols-2";

  return (
    <div className={`grid ${grid} gap-2`}>
      {options.map((o) => {
        const active = selected.includes(o.id);
        const Icon = o.icon;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => toggle(o.id)}
            aria-pressed={active}
            className={`group relative flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-right transition-all duration-200 ${
              active
                ? "border-primary bg-primary text-white shadow-[0_6px_16px_rgba(67,171,255,0.28)]"
                : "border-border bg-white hover:border-primary hover:bg-primary-lightest"
            }`}
          >
            {Icon && (
              <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${active ? "bg-white/20 text-white" : "bg-primary-lightest text-primary group-hover:bg-white"}`}>
                <Icon className="h-4 w-4" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className={`block truncate text-[12px] font-bold ${active ? "text-white" : "text-text-strong"}`}>{o.label}</span>
              {typeof o.count === "number" && (
                <span className={`block text-[12px] ${active ? "text-white/80" : "text-text-muted"}`}>
                  {faDigits(o.count)} {unitLabel}
                </span>
              )}
            </span>
            {active && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
          </button>
        );
      })}
    </div>
  );
}
''')

# ══════════════════════════ 4) SegmentFilter ══════════════════════════
w("apps/web/src/components/shared/filters/SegmentFilter.tsx", r'''@@CLIENT@@
import { faDigits } from "@/lib/api/hotels";
import type { SegmentFilterProps } from "./types";

export default function SegmentFilter({ options, value, onChange }: SegmentFilterProps) {
  return (
    <div className="flex gap-1 rounded-xl border border-border bg-bg-sec p-1">
      {options.map((o) => {
        const active = value === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={active}
            className={`flex flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-lg px-2 py-2 text-[12px] font-bold transition-all ${
              active ? "bg-white text-primary shadow-sm" : "text-text-muted hover:text-text-strong"
            }`}
          >
            {Icon && <Icon className="h-4 w-4" />}
            <span className="text-center leading-tight">{o.label}</span>
            {typeof o.count === "number" && (
              <span className={active ? "text-primary/70" : "text-text-subtle"}>{faDigits(o.count)}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
''')

# ══════════════════════════ 5) ToggleFilter ══════════════════════════
w("apps/web/src/components/shared/filters/ToggleFilter.tsx", r'''@@CLIENT@@
import { faDigits } from "@/lib/api/hotels";
import type { ToggleFilterProps } from "./types";

export default function ToggleFilter({ label, description, checked, onChange, icon: Icon, count }: ToggleFilterProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-right transition-all ${
        checked ? "border-primary bg-primary-lightest" : "border-border bg-white hover:border-primary"
      }`}
    >
      {Icon && (
        <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${checked ? "bg-primary text-white" : "bg-primary-lightest text-primary"}`}>
          <Icon className="h-4 w-4" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold text-text-strong">
          {label}
          {typeof count === "number" && <span className="font-normal text-text-muted"> ({faDigits(count)})</span>}
        </span>
        {description && <span className="block truncate text-[12px] text-text-muted">{description}</span>}
      </span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? "bg-primary" : "bg-border"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-0.5" : "right-0.5"}`} />
      </span>
    </button>
  );
}
''')

# ══════════════════════════ 6) CheckboxGroupFilter ══════════════════════════
w("apps/web/src/components/shared/filters/CheckboxGroupFilter.tsx", r'''@@CLIENT@@
import { Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";

export interface Option {
  id: string | number;
  label: string;
  icon?: LucideIcon;
  count?: number;
}

interface Props {
  options: Option[] | string[];
  selected?: string[];
  onChange?: (selected: string[]) => void;
}

export default function CheckboxGroupFilter({ options, selected = [], onChange }: Props) {
  const opts: Option[] = options.map((o) => (typeof o === "string" ? { id: o, label: o } : o));

  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
    onChange?.(next);
  };

  return (
    <div className="space-y-1">
      {opts.map((o) => {
        const id = String(o.id);
        const active = selected.includes(id);
        const Icon = o.icon;
        return (
          <button
            key={id}
            type="button"
            onClick={() => toggle(id)}
            aria-pressed={active}
            className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-right transition-colors ${
              active ? "bg-primary-lightest" : "hover:bg-bg-sec"
            }`}
          >
            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors ${active ? "border-primary bg-primary text-white" : "border-border bg-white"}`}>
              {active && <Check className="h-3.5 w-3.5" />}
            </span>
            {Icon && <Icon className={`h-4 w-4 shrink-0 ${active ? "text-primary" : "text-text-muted"}`} />}
            <span className={`flex-1 truncate text-[12px] font-bold ${active ? "text-primary-dark" : "text-text"}`}>{o.label}</span>
            {typeof o.count === "number" && (
              <span className="shrink-0 text-[12px] tabular-nums text-text-muted">{faDigits(o.count)}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
''')

# ══════════════════════════ 7) AmenitiesFilter ══════════════════════════
w("apps/web/src/components/shared/filters/AmenitiesFilter.tsx", r'''@@CLIENT@@
import IconChipFilter from "./IconChipFilter";
import type { AmenitiesFilterProps } from "./types";

export default function AmenitiesFilter({ options, selected, onChange, columns = 2 }: AmenitiesFilterProps) {
  return (
    <IconChipFilter
      options={options.map((o) => ({ id: String(o.id), label: o.label, icon: o.icon, count: o.count }))}
      selected={selected}
      onChange={onChange}
      columns={columns}
    />
  );
}
''')

# ══════════════════════════ 8) index ══════════════════════════
w("apps/web/src/components/shared/filters/index.ts", r'''export { default as FilterSection } from "./FilterSection";
export { default as PriceRangeSlider } from "./PriceRangeSlider";
export { default as SearchFilter } from "./SearchFilter";
export { default as StarRatingFilter } from "./StarRatingFilter";
export { default as RatingFilter } from "./RatingFilter";
export { default as AmenitiesFilter } from "./AmenitiesFilter";
export { default as CheckboxGroupFilter } from "./CheckboxGroupFilter";
export { default as IconChipFilter } from "./IconChipFilter";
export { default as SegmentFilter } from "./SegmentFilter";
export { default as ToggleFilter } from "./ToggleFilter";
export { default as FilterChips } from "./FilterChips";
export { default as MobileFilterSheet } from "./MobileFilterSheet";
export { default as DateRangeFilter } from "./DateRangeFilter";
export { default as CategoryFiltersSidebar } from "./CategoryFiltersSidebar";

export type {
  FilterOption,
  FilterSectionProps,
  SearchFilterProps,
  StarRatingFilterProps,
  RatingOption,
  RatingFilterProps,
  AmenitiesFilterProps,
  CheckboxGroupFilterProps,
  ChipOption,
  IconChipFilterProps,
  SegmentOption,
  SegmentFilterProps,
  ToggleFilterProps,
  FilterChip,
  FilterChipsProps,
  MobileFilterSheetProps,
  DateRangeFilterProps,
} from "./types";

export type { FilterConfig } from "./CategoryFiltersSidebar";
''')

# ══════════════════════════ 9) کامپوننت مادر ══════════════════════════
w("apps/web/src/components/shared/filters/CategoryFiltersSidebar.tsx", r'''@@CLIENT@@
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import FilterSection from "./FilterSection";
import SearchFilter from "./SearchFilter";
import RatingFilter from "./RatingFilter";
import StarRatingFilter from "./StarRatingFilter";
import AmenitiesFilter from "./AmenitiesFilter";
import CheckboxGroupFilter from "./CheckboxGroupFilter";
import type { Option } from "./CheckboxGroupFilter";
import IconChipFilter from "./IconChipFilter";
import SegmentFilter from "./SegmentFilter";
import ToggleFilter from "./ToggleFilter";
import PriceRangeSlider from "./PriceRangeSlider";

/* ═══ Config ═══ */
export interface FilterOption {
  id: string | number;
  label: string;
  icon?: LucideIcon;
  count?: number;
}
export interface RatingOption { val: number; label: string }

export interface BaseFilterConfig {
  type: string;
  stateKey: string;
  title?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
}
export interface SearchFilterConfig extends BaseFilterConfig {
  type: "search"; placeholder?: string; label?: string;
}
export interface CheckboxFilterConfig extends BaseFilterConfig {
  type: "checkbox"; options: FilterOption[] | string[];
}
export interface ChipsFilterConfig extends BaseFilterConfig {
  type: "chips";
  options: Array<{ id: string; label: string; icon?: LucideIcon; count?: number }>;
  columns?: 1 | 2 | 3;
  unitLabel?: string;
}
export interface RatingFilterConfig extends BaseFilterConfig {
  type: "rating"; options: RatingOption[];
}
export interface StarRatingFilterConfig extends BaseFilterConfig {
  type: "stars"; options: number[];
}
export interface AmenitiesFilterConfig extends BaseFilterConfig {
  type: "amenities"; options: FilterOption[]; columns?: 2 | 3;
}
export interface PriceRangeFilterConfig extends BaseFilterConfig {
  type: "price-range"; min: number; max: number; step?: number;
}
export interface SelectFilterConfig extends BaseFilterConfig {
  type: "select";
  options: Array<{ value: string; label: string }>;
  defaultValue?: string;
}
export interface SegmentFilterConfig extends BaseFilterConfig {
  type: "segment";
  options: Array<{ value: string; label: string; icon?: LucideIcon; count?: number }>;
  defaultValue?: string;
}
export interface ToggleFilterConfig extends BaseFilterConfig {
  type: "toggle";
  label: string;
  description?: string;
  toggleIcon?: LucideIcon;
  count?: number;
}

export type FilterConfig =
  | SearchFilterConfig
  | CheckboxFilterConfig
  | ChipsFilterConfig
  | RatingFilterConfig
  | StarRatingFilterConfig
  | AmenitiesFilterConfig
  | PriceRangeFilterConfig
  | SelectFilterConfig
  | SegmentFilterConfig
  | ToggleFilterConfig;

interface Props<TFilters> {
  filters: TFilters;
  onChange: (filters: TFilters) => void;
  filterConfig: FilterConfig[];
  totalCount?: number;
  filteredCount?: number;
  compact?: boolean;
}

/* ═══ کامپوننت مادر سایدبار فیلترها ═══ */
export default function CategoryFiltersSidebar<TFilters extends Record<string, any>>({
  filters, onChange, filterConfig, totalCount, filteredCount, compact = false,
}: Props<TFilters>) {
  if (!filters) return null;

  const getDefaultValue = (config: FilterConfig): unknown => {
    switch (config.type) {
      case "search": return "";
      case "checkbox":
      case "chips":
      case "stars":
      case "amenities": return [];
      case "rating": return 0;
      case "price-range": return [config.min, config.max];
      case "select":
      case "segment": return config.defaultValue ?? "";
      case "toggle": return false;
      default: return null;
    }
  };

  const isActive = (config: FilterConfig): boolean => {
    const value = filters[config.stateKey];
    if (config.type === "price-range") {
      const [lo, hi] = (value as [number, number]) ?? [config.min, config.max];
      return lo > config.min || hi < config.max;
    }
    if (config.type === "select" || config.type === "segment") {
      return String(value ?? "") !== String(config.defaultValue ?? "");
    }
    if (config.type === "toggle") return Boolean(value);
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "string") return value.length > 0;
    if (typeof value === "number") return value > 0;
    return false;
  };

  const hasActive = filterConfig.some(isActive);

  const reset = () => {
    const next: Record<string, unknown> = { ...filters };
    filterConfig.forEach((c) => { next[c.stateKey] = getDefaultValue(c); });
    onChange(next as TFilters);
  };

  const normalizeOptions = (opts: FilterOption[] | string[]): Option[] =>
    opts.map((o) => (typeof o === "string" ? { id: o, label: o } : o));

  const renderFilter = (config: FilterConfig) => {
    const { type, stateKey } = config;

    switch (type) {
      case "search":
        return (
          <SearchFilter
            value={filters[stateKey] || ""}
            onChange={(value) => onChange({ ...filters, [stateKey]: value })}
            placeholder={config.placeholder}
            label={config.label}
          />
        );

      case "checkbox":
        return (
          <FilterSection title={config.title} icon={config.icon} badge={filters[stateKey]?.length || undefined} defaultOpen={config.defaultOpen}>
            <CheckboxGroupFilter
              options={normalizeOptions(config.options)}
              selected={filters[stateKey] || []}
              onChange={(selected) => onChange({ ...filters, [stateKey]: selected })}
            />
          </FilterSection>
        );

      case "chips":
        return (
          <FilterSection title={config.title} icon={config.icon} badge={filters[stateKey]?.length || undefined} defaultOpen={config.defaultOpen}>
            <IconChipFilter
              options={config.options}
              selected={filters[stateKey] || []}
              onChange={(selected) => onChange({ ...filters, [stateKey]: selected })}
              columns={config.columns ?? 2}
              unitLabel={config.unitLabel}
            />
          </FilterSection>
        );

      case "rating":
        return (
          <FilterSection title={config.title} icon={config.icon} defaultOpen={config.defaultOpen}>
            <RatingFilter
              options={config.options}
              selected={filters[stateKey] || 0}
              onChange={(rating) => onChange({ ...filters, [stateKey]: rating })}
            />
          </FilterSection>
        );

      case "stars":
        return (
          <FilterSection title={config.title} icon={config.icon} badge={filters[stateKey]?.length || undefined} defaultOpen={config.defaultOpen}>
            <StarRatingFilter
              options={config.options}
              selected={filters[stateKey] || []}
              onChange={(stars) => onChange({ ...filters, [stateKey]: stars })}
            />
          </FilterSection>
        );

      case "amenities":
        return (
          <FilterSection title={config.title} icon={config.icon} badge={filters[stateKey]?.length || undefined} defaultOpen={config.defaultOpen}>
            <AmenitiesFilter
              options={config.options}
              selected={filters[stateKey] || []}
              onChange={(amenities) => onChange({ ...filters, [stateKey]: amenities })}
              columns={config.columns}
            />
          </FilterSection>
        );

      case "price-range":
        return (
          <FilterSection title={config.title} icon={config.icon} defaultOpen={config.defaultOpen}>
            <PriceRangeSlider
              min={config.min}
              max={config.max}
              step={config.step}
              value={filters[stateKey] || [config.min, config.max]}
              onChange={(range) => onChange({ ...filters, [stateKey]: range })}
            />
          </FilterSection>
        );

      case "select":
        return (
          <FilterSection title={config.title} icon={config.icon} defaultOpen={config.defaultOpen}>
            <select
              value={filters[stateKey] ?? config.defaultValue ?? ""}
              onChange={(e) => onChange({ ...filters, [stateKey]: e.target.value })}
              className="h-9 w-full cursor-pointer rounded-lg border border-border bg-white px-3 text-[12px] font-bold text-text outline-none focus:border-primary"
            >
              {config.options.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
            </select>
          </FilterSection>
        );

      case "segment":
        return (
          <FilterSection title={config.title} icon={config.icon} defaultOpen={config.defaultOpen}>
            <SegmentFilter
              options={config.options}
              value={filters[stateKey] ?? config.defaultValue ?? ""}
              onChange={(value) => onChange({ ...filters, [stateKey]: value })}
            />
          </FilterSection>
        );

      case "toggle":
        return (
          <div className="py-2">
            <ToggleFilter
              label={config.label}
              description={config.description}
              icon={config.toggleIcon}
              count={config.count}
              checked={Boolean(filters[stateKey])}
              onChange={(checked) => onChange({ ...filters, [stateKey]: checked })}
            />
          </div>
        );

      default:
        return null;
    }
  };

  const content = (
    <>
      {compact && hasActive && (
        <div className="mb-3 flex items-center justify-end border-b border-border pb-3">
          <button onClick={reset} className="flex cursor-pointer items-center gap-1 text-[12px] font-bold text-danger transition hover:text-danger-dark">
            <RotateCcw className="h-3 w-3" /><span>پاک کردن فیلترها</span>
          </button>
        </div>
      )}
      {filterConfig.map((config, i) => (<div key={`${config.type}-${config.stateKey}-${i}`}>{renderFilter(config)}</div>))}
    </>
  );

  if (compact) return <div className="text-[13px]">{content}</div>;

  return (
    <aside className="overflow-hidden rounded-lg border border-border bg-white text-[13px] shadow-card transition-shadow duration-500 ease-out hover:shadow-card-hover">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          <span className="text-sm font-bold text-text-strong">فیلترها</span>
          {typeof filteredCount === "number" && (
            <span className="rounded-full bg-primary-lightest px-2 py-0.5 text-[12px] font-bold text-primary-dark">
              {faDigits(filteredCount)}{typeof totalCount === "number" ? ` / ${faDigits(totalCount)}` : ""}
            </span>
          )}
        </div>
        {hasActive && (
          <button onClick={reset} className="flex cursor-pointer items-center gap-1 text-[12px] font-bold text-danger transition hover:text-danger-dark">
            <RotateCcw className="h-3 w-3" /><span>پاک کردن</span>
          </button>
        )}
      </div>
      <div className="px-4 py-1">{content}</div>
    </aside>
  );
}
''')

# ══════════════════════════ 10) موتور فیلتر تور ══════════════════════════
w("apps/web/src/components/tours/filters/tour-filter-engine.ts", r'''/**
 * موتور فیلتر تور — تنها منبع حقیقت برای گزینه‌ها، شمارش‌ها و اعمال فیلتر.
 * گزینه‌هایی که روی «همه‌ی تورها» صدق می‌کنند حذف می‌شوند (فیلتر بی‌فایده ممنوع).
 */
import * as faCal from "date-fns-jalali";
import type { ApiTour } from "@/types/tour";
import { faDigits } from "@/lib/api/hotels";
import { minTourPrice, tourNights } from "@/lib/api/tours";

export type Availability = "any" | "available" | "limited";

export type TourFiltersState = {
  destinations: string[];
  categories: string[];
  months: string[];
  durations: string[];
  transports: string[];
  services: string[];
  hotelStars: string[];
  availability: Availability;
  departure: string;
  discountedOnly: boolean;
  priceRange: [number, number];
};

export const DEFAULT_TOUR_FILTERS: TourFiltersState = {
  destinations: [], categories: [], months: [], durations: [], transports: [],
  services: [], hotelStars: [], availability: "any", departure: "any",
  discountedOnly: false, priceRange: [0, 0],
};

export const DURATION_BUCKETS = [
  { id: "1-3", label: "۱ تا ۳ شب", min: 1, max: 3 },
  { id: "4-6", label: "۴ تا ۶ شب", min: 4, max: 6 },
  { id: "7-9", label: "۷ تا ۹ شب", min: 7, max: 9 },
  { id: "10+", label: "۱۰ شب و بیشتر", min: 10, max: 999 },
];

export const TRANSPORT_LABELS: Record<string, string> = {
  AIR: "هواپیما", TRAIN: "قطار", BUS: "اتوبوس", SHIP: "کشتی / کروز", VAN: "ون / خودرو",
};

export const SERVICE_LABELS: Record<string, string> = {
  GUIDE: "راهنمای تور", INSURANCE: "بیمه مسافرتی", BREAKFAST: "صبحانه", LUNCH: "ناهار",
  DINNER: "شام", TRANSFER: "ترانسفر", VISA: "ویزا", ENTRY: "ورودی اماکن", CITY: "گشت شهری",
  FLIGHT: "پرواز", HOTEL: "اقامت هتل",
};

export const STAR_LABELS: Record<string, string> = {
  "5": "۵ ستاره", "4": "۴ ستاره", "3": "۳ ستاره", "2": "۲ ستاره", "1": "۱ ستاره",
};

export const DEPARTURE_OPTIONS = [
  { value: "any", label: "هر زمان" },
  { value: "30", label: "تا ۳۰ روز" },
  { value: "60", label: "تا ۶۰ روز" },
  { value: "90", label: "تا ۹۰ روز" },
];

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  any: "همه", available: "ظرفیت دارد", limited: "ظرفیت محدود",
};

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

/* ───────── استخراج ویژگی‌های واقعی از داده ───────── */

export function upcomingDates(t: ApiTour, now: number) {
  return (t.dates ?? [])
    .filter((d) => d.status === "ACTIVE" && new Date(d.startDate).getTime() > now)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function monthKey(iso: string): string {
  try { return faCal.format(new Date(iso), "yyyy/MM"); } catch { return ""; }
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("/");
  const idx = Number(m) - 1;
  return `${MONTHS[idx] ?? m} ${faDigits(y ?? "")}`;
}

export function tourMonths(t: ApiTour, now: number): string[] {
  return Array.from(new Set(upcomingDates(t, now).map((d) => monthKey(d.startDate)).filter(Boolean)));
}

export function transportKeys(t: ApiTour): string[] {
  const out = new Set<string>();
  const raw = `${t.transportType ?? ""}`.toLowerCase();
  const segs = (t.cruiseSegments ?? []).map((s) => `${s.kind ?? ""}`.toUpperCase());
  const vehicle = `${t.vehicle?.kind ?? ""}`.toUpperCase();
  const kind = `${t.tourKind ?? ""}`.toUpperCase();

  if (/هواپیما|پرواز|flight|air/i.test(raw) || segs.includes("FLIGHT") || vehicle.includes("PLANE")) out.add("AIR");
  if (/قطار|train|rail/i.test(raw) || vehicle.includes("TRAIN") || kind === "TRAIN") out.add("TRAIN");
  if (/اتوبوس|bus|زمینی/i.test(raw) || vehicle.includes("BUS")) out.add("BUS");
  if (/کشتی|کروز|ship|cruise/i.test(raw) || vehicle.includes("SHIP") || kind === "CRUISE") out.add("SHIP");
  if (/ون|خودرو|سواری|van|car/i.test(raw) || vehicle.includes("VAN")) out.add("VAN");
  if (segs.includes("TRANSFER") && out.size === 0) out.add("VAN");
  return Array.from(out);
}

const SERVICE_RULES: Array<[string, RegExp]> = [
  ["GUIDE", /راهنما|لیدر|leader|guide/i],
  ["INSURANCE", /بیمه|insurance/i],
  ["BREAKFAST", /صبحانه|breakfast/i],
  ["LUNCH", /ناهار|ناحار|lunch/i],
  ["DINNER", /شام|dinner/i],
  ["TRANSFER", /ترانسفر|انتقال|transfer/i],
  ["VISA", /ویزا|visa/i],
  ["ENTRY", /ورودی|اماکن|بلیط بازدید|entrance/i],
  ["CITY", /گشت|شهرگردی|city tour/i],
  ["FLIGHT", /پرواز|هواپیما|flight/i],
  ["HOTEL", /هتل|اقامت|hotel/i],
];

export function serviceKeys(t: ApiTour): string[] {
  const out = new Set<string>();
  for (const s of t.services ?? []) {
    if (s.isIncluded === false) continue;
    const name = `${s.name ?? ""}`;
    for (const [key, rx] of SERVICE_RULES) if (rx.test(name)) out.add(key);
  }
  return Array.from(out);
}

export function starKeys(t: ApiTour): string[] {
  const out = new Set<string>();
  for (const rel of t.hotelRelations ?? []) {
    const s = Number(rel.hotel?.stars ?? 0);
    if (s >= 1 && s <= 5) out.add(String(Math.round(s)));
  }
  const v = Number(t.vehicle?.stars ?? 0);
  if (v >= 1 && v <= 5) out.add(String(Math.round(v)));
  return Array.from(out);
}

export function discountPct(t: ApiTour): number {
  const vals = Object.values(t.discounts ?? {}).map((v) => Number(v) || 0);
  return vals.length ? Math.max(0, ...vals) : 0;
}

export function maxSeats(t: ApiTour, now: number): number {
  return upcomingDates(t, now).reduce((m, d) => Math.max(m, Number(d.remainingCapacity) || 0), 0);
}

export function hasLimitedSeat(t: ApiTour, now: number): boolean {
  return upcomingDates(t, now).some((d) => {
    const r = Number(d.remainingCapacity) || 0;
    return r > 0 && r <= 5;
  });
}

export function nextDeparture(t: ApiTour, now: number) {
  return upcomingDates(t, now)[0];
}

/* ───────── گزینه‌ها + شمارش واقعی ───────── */

export interface CountedOption { id: string; label: string; count: number }

export interface TourFilterOptions {
  total: number;
  destinations: CountedOption[];
  categories: CountedOption[];
  months: CountedOption[];
  durations: CountedOption[];
  transports: CountedOption[];
  services: CountedOption[];
  hotelStars: CountedOption[];
  availability: Array<{ value: Availability; label: string; count: number }>;
  showAvailability: boolean;
  discountedCount: number;
  showDiscount: boolean;
  showDeparture: boolean;
  bounds: [number, number];
  currency: string;
  step: number;
}

export function buildTourFilterOptions(tours: ApiTour[], now: number): TourFilterOptions {
  const total = tours.length;
  const useful = (list: CountedOption[]) => list.filter((o) => o.count > 0 && (total <= 1 || o.count < total));

  const named = (pick: (t: ApiTour) => { id: string; label: string } | null) => {
    const m = new Map<string, { label: string; count: number }>();
    for (const t of tours) {
      const v = pick(t);
      if (!v?.id) continue;
      const e = m.get(v.id) ?? { label: v.label, count: 0 };
      e.count++; m.set(v.id, e);
    }
    return Array.from(m.entries()).map(([id, v]) => ({ id, label: v.label, count: v.count }));
  };

  const tally = (pick: (t: ApiTour) => string[], labels: Record<string, string>) => {
    const m = new Map<string, number>();
    for (const t of tours) for (const k of new Set(pick(t))) m.set(k, (m.get(k) ?? 0) + 1);
    return Array.from(m.entries()).map(([id, count]) => ({ id, label: labels[id] ?? id, count }));
  };

  const destinations = useful(named((t) => (t.destination ? { id: t.destination.id, label: t.destination.name } : null)))
    .sort((a, b) => b.count - a.count);
  const categories = useful(named((t) => (t.category ? { id: t.category.id, label: t.category.name } : null)))
    .sort((a, b) => b.count - a.count);

  const months = useful(tally((t) => tourMonths(t, now), {}))
    .map((o) => ({ ...o, label: monthLabel(o.id) }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const durations = useful(
    DURATION_BUCKETS.map((b) => ({
      id: b.id,
      label: b.label,
      count: tours.filter((t) => { const n = tourNights(t); return n >= b.min && n <= b.max; }).length,
    })),
  );

  const transports = useful(tally(transportKeys, TRANSPORT_LABELS)).sort((a, b) => b.count - a.count);
  const services = useful(tally(serviceKeys, SERVICE_LABELS)).sort((a, b) => b.count - a.count);
  const hotelStars = useful(tally(starKeys, STAR_LABELS)).sort((a, b) => Number(b.id) - Number(a.id));

  const availableCount = tours.filter((t) => maxSeats(t, now) > 0).length;
  const limitedCount = tours.filter((t) => hasLimitedSeat(t, now)).length;
  const availability: Array<{ value: Availability; label: string; count: number }> = [
    { value: "any", label: AVAILABILITY_LABELS.any, count: total },
    { value: "available", label: AVAILABILITY_LABELS.available, count: availableCount },
    { value: "limited", label: AVAILABILITY_LABELS.limited, count: limitedCount },
  ];
  const showAvailability = total > 1 && (availableCount < total || (limitedCount > 0 && limitedCount < total));

  const discountedCount = tours.filter((t) => discountPct(t) > 0).length;
  const showDiscount = total > 1 && discountedCount > 0 && discountedCount < total;
  const showDeparture = total > 1 && tours.some((t) => upcomingDates(t, now).length > 0);

  const curMap = new Map<string, number>();
  for (const t of tours) { const c = t.primaryCurrency || "IRR"; curMap.set(c, (curMap.get(c) ?? 0) + 1); }
  const currency = Array.from(curMap.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "IRR";

  const prices = tours.filter((t) => (t.primaryCurrency || "IRR") === currency).map(minTourPrice).filter((p) => p > 0);
  const bounds: [number, number] = prices.length ? [Math.min(...prices), Math.max(...prices)] : [0, 0];
  const span = bounds[1] - bounds[0];
  let step = 1;
  if (span > 0) {
    const rawStep = span / 40;
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    step = Math.max(1, Math.round(rawStep / mag) * mag);
  }

  return {
    total, destinations, categories, months, durations, transports, services, hotelStars,
    availability, showAvailability, discountedCount, showDiscount, showDeparture, bounds, currency, step,
  };
}

/* ───────── اعمال فیلتر ───────── */

export interface MatchContext { now: number; currency: string; bounds: [number, number] }

export function priceFilterActive(f: TourFiltersState, bounds: [number, number]): boolean {
  return f.priceRange[1] > 0 && (f.priceRange[0] > bounds[0] || f.priceRange[1] < bounds[1]);
}

export function matchesTour(t: ApiTour, f: TourFiltersState, ctx: MatchContext): boolean {
  if (f.destinations.length && !f.destinations.includes(t.destination?.id ?? "")) return false;
  if (f.categories.length && !f.categories.includes(t.category?.id ?? "")) return false;

  if (f.months.length) {
    const ms = tourMonths(t, ctx.now);
    if (!f.months.some((m) => ms.includes(m))) return false;
  }

  if (f.durations.length) {
    const n = tourNights(t);
    const ok = f.durations.some((id) => {
      const b = DURATION_BUCKETS.find((x) => x.id === id);
      return !!b && n >= b.min && n <= b.max;
    });
    if (!ok) return false;
  }

  if (f.transports.length) {
    const ks = transportKeys(t);
    if (!f.transports.some((k) => ks.includes(k))) return false;
  }

  if (f.services.length) {
    const ks = serviceKeys(t);
    if (!f.services.every((k) => ks.includes(k))) return false;
  }

  if (f.hotelStars.length) {
    const ks = starKeys(t);
    if (!f.hotelStars.some((k) => ks.includes(k))) return false;
  }

  if (f.availability === "available" && maxSeats(t, ctx.now) <= 0) return false;
  if (f.availability === "limited" && !hasLimitedSeat(t, ctx.now)) return false;

  if (f.departure !== "any") {
    const nd = nextDeparture(t, ctx.now);
    if (!nd) return false;
    const days = (new Date(nd.startDate).getTime() - ctx.now) / 86400000;
    if (days > Number(f.departure)) return false;
  }

  if (f.discountedOnly && discountPct(t) <= 0) return false;

  if (priceFilterActive(f, ctx.bounds) && (t.primaryCurrency || "IRR") === ctx.currency) {
    const p = minTourPrice(t);
    if (p < f.priceRange[0] || p > f.priceRange[1]) return false;
  }

  return true;
}

export function sortTours(tours: ApiTour[], sort: string, now: number): ApiTour[] {
  const dep = (t: ApiTour) => nextDeparture(t, now)?.startDate ?? "9999";
  const by: Record<string, (a: ApiTour, b: ApiTour) => number> = {
    price_asc: (a, b) => minTourPrice(a) - minTourPrice(b),
    price_desc: (a, b) => minTourPrice(b) - minTourPrice(a),
    duration: (a, b) => tourNights(a) - tourNights(b),
    departure: (a, b) => dep(a).localeCompare(dep(b)),
    discount: (a, b) => discountPct(b) - discountPct(a),
    capacity: (a, b) => maxSeats(b, now) - maxSeats(a, now),
  };
  const fn = by[sort];
  return fn ? [...tours].sort(fn) : tours;
}

export function countActiveFilters(f: TourFiltersState, bounds: [number, number]): number {
  return (
    f.destinations.length + f.categories.length + f.months.length + f.durations.length +
    f.transports.length + f.services.length + f.hotelStars.length +
    (f.availability !== "any" ? 1 : 0) +
    (f.departure !== "any" ? 1 : 0) +
    (f.discountedOnly ? 1 : 0) +
    (priceFilterActive(f, bounds) ? 1 : 0)
  );
}
''')

# ══════════════════════════ 11) سایدبار فیلتر تور ══════════════════════════
w("apps/web/src/components/tours/sections/TourFiltersSidebar.tsx", r'''@@CLIENT@@
import {
  MapPin, Tag, CalendarDays, Clock, Plane, TrainFront, Bus, Ship, Car,
  ConciergeBell, ShieldCheck, Coffee, UtensilsCrossed, Moon, BusFront,
  Stamp, Ticket, Building2, Star, Wallet, Users, BadgePercent, CalendarClock,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import CategoryFiltersSidebar from "@/components/shared/filters/CategoryFiltersSidebar";
import type { FilterConfig } from "@/components/shared/filters/CategoryFiltersSidebar";
import {
  DEPARTURE_OPTIONS, priceFilterActive,
  type TourFiltersState, type TourFilterOptions,
} from "../filters/tour-filter-engine";

const TRANSPORT_ICON: Record<string, LucideIcon> = { AIR: Plane, TRAIN: TrainFront, BUS: Bus, SHIP: Ship, VAN: Car };
const SERVICE_ICON: Record<string, LucideIcon> = {
  GUIDE: ConciergeBell, INSURANCE: ShieldCheck, BREAKFAST: Coffee, LUNCH: UtensilsCrossed,
  DINNER: Moon, TRANSFER: BusFront, VISA: Stamp, ENTRY: Ticket, CITY: Building2,
  FLIGHT: Plane, HOTEL: Building2,
};
const AVAILABILITY_ICON: Record<string, LucideIcon> = { any: Users, available: Users, limited: BadgePercent };

interface Props {
  filters: TourFiltersState;
  onChange: (f: TourFiltersState) => void;
  options: TourFilterOptions;
  filteredCount: number;
  compact?: boolean;
}

/** فیلتر تور — کامپوننت مادر + گزینه‌های برگرفته از داده‌ی واقعی */
export default function TourFiltersSidebar({ filters, onChange, options, filteredCount, compact = false }: Props) {
  const config: FilterConfig[] = [];

  if (options.destinations.length > 0) {
    config.push({
      type: "chips", stateKey: "destinations", title: "مقصد", columns: 2, unitLabel: "تور",
      icon: <MapPin className="h-3.5 w-3.5" />,
      options: options.destinations.map((d) => ({ ...d, icon: MapPin })),
    });
  }

  if (options.months.length > 0) {
    config.push({
      type: "chips", stateKey: "months", title: "ماه حرکت", columns: 2, unitLabel: "تور",
      icon: <CalendarDays className="h-3.5 w-3.5" />,
      options: options.months.map((m) => ({ ...m, icon: CalendarDays })),
    });
  }

  if (options.durations.length > 0) {
    config.push({
      type: "chips", stateKey: "durations", title: "مدت سفر", columns: 2, unitLabel: "تور",
      icon: <Clock className="h-3.5 w-3.5" />,
      options: options.durations.map((d) => ({ ...d, icon: Clock })),
    });
  }

  if (options.bounds[1] > options.bounds[0]) {
    config.push({
      type: "price-range", stateKey: "priceRange",
      title: "محدوده قیمت (هر نفر)",
      icon: <Wallet className="h-3.5 w-3.5" />,
      min: options.bounds[0], max: options.bounds[1], step: options.step,
    });
  }

  if (options.services.length > 0) {
    config.push({
      type: "chips", stateKey: "services", title: "خدمات شامل", columns: 2, unitLabel: "تور",
      icon: <ConciergeBell className="h-3.5 w-3.5" />,
      options: options.services.map((s) => ({ ...s, icon: SERVICE_ICON[s.id] ?? ConciergeBell })),
    });
  }

  if (options.transports.length > 0) {
    config.push({
      type: "chips", stateKey: "transports", title: "حمل‌ونقل", columns: 2, unitLabel: "تور",
      icon: <Plane className="h-3.5 w-3.5" />,
      options: options.transports.map((t) => ({ ...t, icon: TRANSPORT_ICON[t.id] ?? Plane })),
    });
  }

  if (options.hotelStars.length > 0) {
    config.push({
      type: "chips", stateKey: "hotelStars", title: "درجه اقامت", columns: 2, unitLabel: "تور",
      icon: <Star className="h-3.5 w-3.5" />,
      options: options.hotelStars.map((s) => ({ ...s, icon: Star })),
    });
  }

  if (options.categories.length > 0) {
    config.push({
      type: "chips", stateKey: "categories", title: "دسته‌بندی", columns: 2, unitLabel: "تور",
      defaultOpen: false,
      icon: <Tag className="h-3.5 w-3.5" />,
      options: options.categories.map((c) => ({ ...c, icon: Tag })),
    });
  }

  if (options.showAvailability) {
    config.push({
      type: "segment", stateKey: "availability", title: "ظرفیت", defaultValue: "any",
      icon: <Users className="h-3.5 w-3.5" />,
      options: options.availability
        .filter((a) => a.value === "any" || a.count > 0)
        .map((a) => ({ value: a.value, label: a.label, count: a.count, icon: AVAILABILITY_ICON[a.value] ?? Users })),
    });
  }

  if (options.showDeparture) {
    config.push({
      type: "segment", stateKey: "departure", title: "نزدیک‌ترین حرکت", defaultValue: "any",
      icon: <CalendarClock className="h-3.5 w-3.5" />,
      options: DEPARTURE_OPTIONS.map((d) => ({ ...d, icon: CalendarClock })),
    });
  }

  if (options.showDiscount) {
    config.push({
      type: "toggle", stateKey: "discountedOnly",
      label: "فقط تورهای تخفیف‌دار",
      description: "تورهایی که درصد تخفیف فعال دارند",
      toggleIcon: BadgePercent,
      count: options.discountedCount,
    });
  }

  const sidebarFilters: TourFiltersState = {
    ...filters,
    priceRange: priceFilterActive(filters, options.bounds) || filters.priceRange[1] > 0 ? filters.priceRange : options.bounds,
  };

  return (
    <CategoryFiltersSidebar
      filters={sidebarFilters}
      onChange={onChange}
      filterConfig={config}
      totalCount={options.total}
      filteredCount={filteredCount}
      compact={compact}
    />
  );
}
''')

# ══════════════════════════ 12) Explorer ══════════════════════════
w("apps/web/src/components/tours/explorer/ToursExplorer.tsx", r'''@@CLIENT@@
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal, Search, LayoutGrid, Rows3, Heart, Scale, X, RotateCcw, Backpack, Undo2 } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { extractTourImages } from "@/lib/api/tours";
import type { ApiTour } from "@/types/tour";
import { SortSelect } from "@/components/shared/common";
import { FilterChips, MobileFilterSheet, type FilterChip } from "@/components/shared/filters";
import { KIND_THEME, CUR_LABEL, type KindKey } from "./theme";
import { TourGridCard, TourBoardRow } from "./TourCard";
import { QuickView, CompareModal } from "./QuickView";
import { ExperienceSwitcher } from "./ExperienceSwitcher";
import TourFiltersSidebar from "../sections/TourFiltersSidebar";
import {
  DEFAULT_TOUR_FILTERS, DURATION_BUCKETS, SERVICE_LABELS, TRANSPORT_LABELS, STAR_LABELS,
  AVAILABILITY_LABELS, DEPARTURE_OPTIONS, buildTourFilterOptions, matchesTour, sortTours,
  countActiveFilters, priceFilterActive, monthLabel,
  type TourFiltersState, type Availability,
} from "../filters/tour-filter-engine";

const SORTS = [
  { key: "popular", label: "محبوب‌ترین" },
  { key: "price_asc", label: "ارزان‌ترین" },
  { key: "price_desc", label: "گران‌ترین" },
  { key: "duration", label: "کوتاه‌ترین" },
  { key: "departure", label: "نزدیک‌ترین حرکت" },
  { key: "discount", label: "بیشترین تخفیف" },
  { key: "capacity", label: "بیشترین ظرفیت" },
] as const;

const PAGE = 9;
const FAV_KEY = "tqx-favs";

export default function ToursExplorer({ tours }: { tours: ApiTour[] }) {
  const [kind, setKind] = useState<KindKey>("ALL");
  const [filters, setFilters] = useState<TourFiltersState>(DEFAULT_TOUR_FILTERS);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("popular");
  const [view, setView] = useState<"grid" | "board">("grid");
  const [savedOnly, setSavedOnly] = useState(false);
  const [favs, setFavs] = useState<string[]>([]);
  const [cmp, setCmp] = useState<string[]>([]);
  const [quick, setQuick] = useState<ApiTour | null>(null);
  const [showCmp, setShowCmp] = useState(false);
  const [visible, setVisible] = useState(PAGE);
  const [now] = useState(() => Date.now());
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [mobile, setMobile] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { try { const raw = localStorage.getItem(FAV_KEY); if (raw) setFavs(JSON.parse(raw)); } catch { /* noop */ } }, []);
  useEffect(() => { try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch { /* noop */ } }, [favs]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 4200); return () => clearTimeout(id); }, [toast]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "Escape") { setQuick(null); setShowCmp(false); setMobile(false); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const th = KIND_THEME[kind];

  const counts = useMemo(() => {
    const c: Record<KindKey, number> = { ALL: tours.length, SINGLE: 0, COMBINED: 0, CRUISE: 0, TRAIN: 0 };
    tours.forEach((t) => { const k = (t.tourKind || "SINGLE") as KindKey; if (c[k] != null) c[k]++; });
    return c;
  }, [tours]);

  const kindTours = useMemo(
    () => tours.filter((t) => kind === "ALL" || (t.tourKind || "SINGLE") === kind),
    [tours, kind],
  );

  const options = useMemo(() => buildTourFilterOptions(kindTours, now), [kindTours, now]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const ctx = { now, currency: options.currency, bounds: options.bounds };
    const list = kindTours.filter((t) => {
      if (query && !`${t.title} ${t.destination?.name ?? ""} ${t.category?.name ?? ""}`.toLowerCase().includes(query)) return false;
      if (savedOnly && !favs.includes(t.id)) return false;
      return matchesTour(t, filters, ctx);
    });
    return sortTours(list, sort, now);
  }, [kindTours, q, savedOnly, favs, filters, sort, now, options.currency, options.bounds]);

  useEffect(() => { setVisible(PAGE); }, [kind, q, filters, sort, savedOnly]);

  const patch = useCallback((p: Partial<TourFiltersState>) => setFilters((f) => ({ ...f, ...p })), []);

  const changeKind = useCallback((k: KindKey) => {
    setKind(k);
    setFilters(DEFAULT_TOUR_FILTERS);
  }, []);

  const toggleFav = useCallback((t: ApiTour) => {
    setFavs((prev) => {
      if (prev.includes(t.id)) {
        setToast({ msg: "از ذخیره‌شده‌ها حذف شد", undo: () => setFavs((p) => [...p, t.id]) });
        return prev.filter((x) => x !== t.id);
      }
      setToast({ msg: "در لیست ذخیره‌شده‌ها قرار گرفت" });
      return [...prev, t.id];
    });
  }, []);

  const toggleCmp = useCallback((t: ApiTour) => {
    setCmp((prev) => {
      if (prev.includes(t.id)) return prev.filter((x) => x !== t.id);
      if (prev.length >= 3) { setToast({ msg: "حداکثر ۳ تور قابل مقایسه است" }); return prev; }
      return [...prev, t.id];
    });
  }, []);

  const clearAll = useCallback(() => { setQ(""); setFilters(DEFAULT_TOUR_FILTERS); setSavedOnly(false); }, []);

  const activeCount = countActiveFilters(filters, options.bounds);
  const priceOn = priceFilterActive(filters, options.bounds);

  const chips: FilterChip[] = [
    ...(q ? [{ key: "q", label: `جستجو: ${q}`, onRemove: () => setQ("") }] : []),
    ...(savedOnly ? [{ key: "saved", label: "ذخیره‌شده‌ها", onRemove: () => setSavedOnly(false) }] : []),
    ...filters.destinations.map((id) => ({
      key: `dest-${id}`,
      label: options.destinations.find((o) => o.id === id)?.label ?? "مقصد",
      onRemove: () => patch({ destinations: filters.destinations.filter((x) => x !== id) }),
    })),
    ...filters.months.map((id) => ({
      key: `month-${id}`, label: monthLabel(id),
      onRemove: () => patch({ months: filters.months.filter((x) => x !== id) }),
    })),
    ...filters.durations.map((id) => ({
      key: `dur-${id}`,
      label: DURATION_BUCKETS.find((b) => b.id === id)?.label ?? id,
      onRemove: () => patch({ durations: filters.durations.filter((x) => x !== id) }),
    })),
    ...filters.services.map((id) => ({
      key: `srv-${id}`, label: SERVICE_LABELS[id] ?? id,
      onRemove: () => patch({ services: filters.services.filter((x) => x !== id) }),
    })),
    ...filters.transports.map((id) => ({
      key: `trn-${id}`, label: TRANSPORT_LABELS[id] ?? id,
      onRemove: () => patch({ transports: filters.transports.filter((x) => x !== id) }),
    })),
    ...filters.hotelStars.map((id) => ({
      key: `star-${id}`, label: STAR_LABELS[id] ?? id,
      onRemove: () => patch({ hotelStars: filters.hotelStars.filter((x) => x !== id) }),
    })),
    ...filters.categories.map((id) => ({
      key: `cat-${id}`,
      label: options.categories.find((o) => o.id === id)?.label ?? "دسته",
      onRemove: () => patch({ categories: filters.categories.filter((x) => x !== id) }),
    })),
    ...(filters.availability !== "any" ? [{
      key: "avail", label: AVAILABILITY_LABELS[filters.availability as Availability],
      onRemove: () => patch({ availability: "any" }),
    }] : []),
    ...(filters.departure !== "any" ? [{
      key: "dep",
      label: DEPARTURE_OPTIONS.find((d) => d.value === filters.departure)?.label ?? "حرکت",
      onRemove: () => patch({ departure: "any" }),
    }] : []),
    ...(filters.discountedOnly ? [{ key: "disc", label: "تخفیف‌دار", onRemove: () => patch({ discountedOnly: false }) }] : []),
    ...(priceOn ? [{
      key: "price",
      label: `${faDigits(filters.priceRange[0].toLocaleString("en-US"))} – ${faDigits(filters.priceRange[1].toLocaleString("en-US"))} ${CUR_LABEL[options.currency] ?? options.currency}`,
      onRemove: () => patch({ priceRange: [0, 0] }),
    }] : []),
  ];

  const shown = filtered.slice(0, visible);
  const cmpTours = cmp.map((id) => tours.find((t) => t.id === id)).filter(Boolean) as ApiTour[];

  const sidebar = (
    <TourFiltersSidebar
      filters={filters}
      onChange={setFilters}
      options={options}
      filteredCount={filtered.length}
    />
  );

  return (
    <div className="tqx relative" style={{ ["--ex-a" as string]: th.a, ["--ex-b" as string]: th.b, ["--ex-c" as string]: th.c } as React.CSSProperties}>
      <ExperienceSwitcher kind={kind} setKind={changeKind} counts={counts} />

      <div className="flex items-start gap-6">
        <aside className="sticky top-24 hidden max-h-[calc(100vh-130px)] w-[290px] shrink-0 overflow-y-auto lg:block">
          {sidebar}
        </aside>

        <div className="min-w-0 flex-1">
          <div className="sticky top-16 z-30 mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-white px-3 py-2.5 shadow-card">
            <div className="relative min-w-[180px] flex-1">
              <input
                ref={searchRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجوی تور یا مقصد…  ( / )"
                className="h-10 w-full rounded-lg border border-border bg-white pe-3 ps-9 text-[12px] outline-none transition focus:border-primary"
              />
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            </div>
            <span className="whitespace-nowrap text-[12px] text-text-muted">
              <strong className="text-text-strong">{faDigits(filtered.length)}</strong> تور
            </span>
            <button onClick={() => setMobile(true)} className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 text-[12px] font-bold lg:hidden">
              <SlidersHorizontal className="h-4 w-4" />فیلتر
              {activeCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[12px] text-white">{faDigits(activeCount)}</span>}
            </button>
            <button
              onClick={() => setSavedOnly((v) => !v)}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[12px] font-bold transition ${savedOnly ? "border-transparent bg-primary text-white" : "border-border text-text-strong hover:bg-bg-sec"}`}
            >
              <Heart className={`h-4 w-4 ${savedOnly ? "fill-current" : ""}`} />{faDigits(favs.length)}
            </button>
            <SortSelect value={sort} onChange={setSort} options={SORTS} />
            <div className="inline-flex h-10 rounded-lg border border-border bg-bg-sec p-0.5">
              {(["grid", "board"] as const).map((v) => {
                const I = v === "grid" ? LayoutGrid : Rows3;
                return (
                  <button key={v} onClick={() => setView(v)} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 text-[12px] font-bold transition ${view === v ? "bg-white text-text-strong shadow-sm" : "text-text-muted"}`}>
                    <I className="h-4 w-4" /><span className="hidden sm:inline">{v === "grid" ? "کارت" : "تابلو"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <FilterChips chips={chips} className="mb-4" />

          {shown.length === 0 ? (
            <div className="rounded-lg border border-border bg-white p-14 text-center">
              <Backpack className="mx-auto mb-3 h-12 w-12 text-text-subtle" />
              <p className="mb-1 text-sm font-extrabold text-text-strong">توری با این فیلترها پیدا نشد</p>
              <p className="mb-5 text-[12px] text-text-muted">محدوده قیمت، ماه حرکت یا خدمات را بازتر کنید.</p>
              <button onClick={clearAll} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-[12px] font-black text-white">
                <RotateCcw className="h-3.5 w-3.5" />پاک کردن همه فیلترها
              </button>
            </div>
          ) : view === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((t, i) => (
                <TourGridCard key={t.id} t={t} i={i} now={now} fav={favs.includes(t.id)} onFav={() => toggleFav(t)} cmp={cmp.includes(t.id)} onCmp={() => toggleCmp(t)} onQuick={() => setQuick(t)} />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {shown.map((t, i) => (
                <TourBoardRow key={t.id} t={t} i={i} now={now} fav={favs.includes(t.id)} onFav={() => toggleFav(t)} cmp={cmp.includes(t.id)} onCmp={() => toggleCmp(t)} onQuick={() => setQuick(t)} />
              ))}
            </div>
          )}

          {visible < filtered.length && (
            <div className="mt-8 text-center">
              <button onClick={() => setVisible((v) => v + PAGE)} className="cursor-pointer rounded-lg border border-border bg-white px-6 py-3 text-sm font-bold text-text-strong transition hover:shadow-md">
                نمایش بیشتر ({faDigits(filtered.length - visible)} مورد دیگر)
              </button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {cmpTours.length > 0 && (
          <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }}
            className="fixed bottom-4 left-1/2 z-[900] flex -translate-x-1/2 items-center gap-3 rounded-lg border border-border bg-white px-4 py-3 shadow-2xl">
            <Scale className="h-4 w-4 text-primary" />
            <div className="flex -space-x-2">
              {cmpTours.map((t) => {
                const im = extractTourImages(t.images)[0];
                return (
                  <div key={t.id} className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white bg-bg-sec">
                    {im ? <Image src={im} alt={t.title} fill unoptimized sizes="36px" className="object-cover" /> : null}
                  </div>
                );
              })}
            </div>
            <span className="text-[12px] font-bold text-text-strong">{faDigits(cmpTours.length)} تور انتخاب شد</span>
            <button onClick={() => setShowCmp(true)} className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-[12px] font-black text-white">مقایسه</button>
            <button onClick={() => setCmp([])} className="grid h-8 w-8 cursor-pointer place-items-center rounded-md text-slate-500 hover:bg-bg-sec"><X className="h-4 w-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            className="fixed bottom-4 right-4 z-[990] flex items-center gap-3 rounded-lg bg-slate-900 px-4 py-3 text-[12px] font-bold text-white shadow-2xl">
            {toast.msg}
            {toast.undo && (
              <button onClick={() => { toast.undo?.(); setToast(null); }} className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/15 px-2 py-1 hover:bg-white/25">
                <Undo2 className="h-3 w-3" />بازگردانی
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <QuickView tour={quick} onClose={() => setQuick(null)} />
      {showCmp && <CompareModal tours={cmpTours} onClose={() => setShowCmp(false)} onRemove={(id) => setCmp((p) => p.filter((x) => x !== id))} />}

      <MobileFilterSheet open={mobile} onClose={() => setMobile(false)} resultCount={filtered.length} resultLabel="نمایش نتایج">
        <TourFiltersSidebar filters={filters} onChange={setFilters} options={options} filteredCount={filtered.length} compact />
      </MobileFilterSheet>
    </div>
  );
}
''')

print("\n══════ فیلترهای تور بازسازی شد ══════")
