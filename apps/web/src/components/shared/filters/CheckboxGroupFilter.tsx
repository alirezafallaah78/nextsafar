"use client";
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
