"use client";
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
