"use client";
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
