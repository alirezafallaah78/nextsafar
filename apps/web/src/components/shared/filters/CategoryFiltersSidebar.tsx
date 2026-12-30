"use client";
import Select from "@/components/ui/Select";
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
            <Select
              value={filters[stateKey] ?? config.defaultValue ?? ""}
              onChange={(e) => onChange({ ...filters, [stateKey]: e.target.value })}
              className="h-9 w-full cursor-pointer rounded-lg border border-border bg-white px-3 text-[12px] font-bold text-text outline-none focus:border-primary"
            >
              {config.options.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
            </Select>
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
