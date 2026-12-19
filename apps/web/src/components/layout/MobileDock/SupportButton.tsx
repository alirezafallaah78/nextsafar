"use client";
import { Headphones } from "lucide-react";
import { useMobileDock } from "./use-mobile-dock";

export default function SupportButton() {
  const { openSupport, supportOpen } = useMobileDock();
  return (
    <button
      type="button"
      onClick={openSupport}
      aria-label="پشتیبانی"
      aria-expanded={supportOpen}
      className="ns-dock-support"
    >
      <Headphones className="w-6 h-6 text-primary" />
      <span className="text-[9px] font-bold text-text-muted leading-none">پشتیبانی</span>
    </button>
  );
}