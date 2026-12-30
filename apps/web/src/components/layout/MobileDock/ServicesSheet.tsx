"use client";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import DockSheet from "./DockSheet";
import { useMobileDock } from "./use-mobile-dock";
import { getIconForUrl } from "../menu-icons";
import { openAssistant } from "./assistant-bridge";

const EXCLUDE = new Set(["/", "/about-us", "/about", "/contact-us", "/contact", "/terms", "/privacy"]);

export default function ServicesSheet() {
  const { servicesOpen, closeSheets, menuItems } = useMobileDock();

  const services = menuItems.filter((m) => m.url && !EXCLUDE.has(m.url));
  const seen = new Set<string>();
  const unique = services.filter((m) => (seen.has(m.url) ? false : (seen.add(m.url), true)));

  return (
    <DockSheet
      open={servicesOpen}
      onClose={closeSheets}
      title="خدمات سفر بعدی"
      subtitle="همه سرویس‌ها یک‌جا"
      icon={<Sparkles className="w-5 h-5" />}
    >
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => { closeSheets(); openAssistant(); }}
          className="flex flex-col items-center gap-2 rounded-xl border border-primary/30 bg-primary-lightest p-3 transition hover:shadow-card-hover"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
            <Sparkles className="w-5 h-5" />
          </span>
          <span className="text-[11px] font-bold text-primary-dark text-center leading-tight">سفر هوشمند</span>
        </button>

        {unique.map((m) => {
          const Icon = getIconForUrl(m.url);
          return (
            <Link
              key={m.id}
              href={m.url}
              onClick={closeSheets}
              className="flex flex-col items-center gap-2 rounded-xl border border-border bg-white p-3 transition hover:border-primary hover:shadow-card-hover"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-bg-sec text-primary">
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-bold text-text-strong text-center leading-tight line-clamp-2">{m.title}</span>
            </Link>
          );
        })}
      </div>
    </DockSheet>
  );
}