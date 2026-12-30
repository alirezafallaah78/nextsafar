"use client";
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
