"use client";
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
