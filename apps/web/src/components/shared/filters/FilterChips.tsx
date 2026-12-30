"use client";
import { X } from "lucide-react";
import type { FilterChipsProps } from "./types";

export default function FilterChips({ chips, className = "", onClearAll }: FilterChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div className={`flex snap-x gap-2 overflow-x-auto overscroll-x-contain pb-1 scrollbar-hide sm:flex-wrap sm:overflow-visible sm:pb-0 ${className}`}>
      {chips.map((chip) => (
        <button key={chip.key} onClick={chip.onRemove}
          className="inline-flex h-8 max-w-[220px] shrink-0 snap-start items-center gap-1 whitespace-nowrap rounded-full bg-primary/10 px-3 text-[12px] font-bold text-primary transition hover:bg-primary/20">
          <span className="truncate">{chip.label}</span>
          <X className="h-3 w-3 shrink-0 text-primary/70" />
        </button>
      ))}
      {onClearAll && (
        <button onClick={onClearAll}
          className="inline-flex h-8 shrink-0 snap-start items-center whitespace-nowrap rounded-full border border-danger/30 px-3 text-[12px] font-bold text-danger transition hover:bg-danger/10">
          پاک کردن همه
        </button>
      )}
    </div>
  );
}
