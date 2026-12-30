import type { LucideIcon } from "lucide-react";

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
export interface FilterChipsProps { chips: FilterChip[]; className?: string; onClearAll?: () => void }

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
