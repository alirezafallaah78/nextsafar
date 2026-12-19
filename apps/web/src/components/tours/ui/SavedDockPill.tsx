"use client";
import { createPortal } from "react-dom";
import { Heart } from "lucide-react";
import { useDockSlot } from "@/components/layout/MobileDock/use-mobile-dock";

interface Props {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  variant?: "dock" | "inline" | "pill";
}

export default function SavedDockPill({ checked, onChange, label = "ذخیره‌شده‌ها", variant = "dock" }: Props) {
  const el = useDockSlot("context");

  const btn = (
    <button
      type="button"
      aria-pressed={checked}
      onClick={() => onChange(!checked)}
      className={
        variant === "inline"
          ? `inline-flex items-center gap-1.5 px-3 py-2.5 rounded-md border text-xs font-bold transition ${
              checked ? "border-primary bg-primary-lightest text-primary-dark" : "border-border bg-white text-text hover:border-primary hover:text-primary"
            }`
          : `ns-dock-pill ns-dock-saved${checked ? " is-active" : ""}`
      }
    >
      <Heart className={`w-4 h-4 ${checked ? "fill-danger text-danger" : variant === "inline" ? "" : "text-primary"}`} />
      <span>{label}</span>
    </button>
  );

  if (variant === "inline" || variant === "pill") return btn;
  if (!el) return null;
  return createPortal(btn, el);
}
