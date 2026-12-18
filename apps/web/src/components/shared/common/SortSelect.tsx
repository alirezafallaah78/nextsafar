"use client";
export interface SortOption { key: string; label: string }

interface SortSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly SortOption[];
  className?: string;
}

export default function SortSelect({ value, onChange, options, className = "" }: SortSelectProps) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="مرتب‌سازی"
      className={`h-10 min-w-0 shrink-0 cursor-pointer truncate rounded-lg border border-border bg-white px-3 text-[13px] font-bold text-text-strong outline-none focus:border-primary ${className}`}>
      {options.map((o) => (<option key={o.key} value={o.key}>{o.label}</option>))}
    </select>
  );
}
