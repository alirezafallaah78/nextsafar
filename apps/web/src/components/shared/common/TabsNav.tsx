"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";

export interface TabItem {
  id: string;
  label: string;
  href?: string;
  icon?: LucideIcon;
  exact?: boolean;
}

interface Props {
  items: TabItem[];
  mode: "scroll" | "route";
  orientation?: "horizontal" | "vertical";
  variant?: "underline" | "pill";
  sticky?: boolean;
  className?: string;
}

/** کامپوننت مادر تب‌ها — افقی (اسکرول‌پذیر + scroll-spy/route) و عمودی (سایدبار) */
export default function TabsNav({ items, mode, orientation = "horizontal", variant = "underline", sticky = false, className = "" }: Props) {
  const pathname = usePathname();
  const [active, setActive] = useState(items[0]?.id ?? "");
  const stripRef = useRef<HTMLDivElement>(null);

  const routeActive = (it: TabItem) => {
    const href = it.href ?? "";
    return it.exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  };
  const isActive = (it: TabItem) => (mode === "route" ? routeActive(it) : active === it.id);

  useEffect(() => {
    if (mode !== "scroll" || orientation !== "horizontal") return;
    const obs = new IntersectionObserver(
      (entries) => { entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }); },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );
    items.forEach((it) => { const el = document.getElementById(it.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [mode, orientation, items]);

  useEffect(() => {
    const el = stripRef.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [active]);

  const handleClick = (e: React.MouseEvent, it: TabItem) => {
    if (mode !== "scroll") return;
    e.preventDefault();
    const el = document.getElementById(it.id);
    if (!el) return;
    const offset = (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--ns-header-offset"), 10) || 84) + 64;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
    setActive(it.id);
  };

  if (orientation === "vertical") {
    return (
      <nav className={`space-y-1 ${className}`}>
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <Link key={it.id} href={it.href ?? "#"}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold transition ${isActive(it) ? "bg-primary-lightest text-primary-dark" : "text-text-muted hover:bg-bg-sec hover:text-text-strong"}`}>
              {Icon && <Icon className="h-4 w-4 shrink-0" />}
              {it.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  const navCls = variant === "underline"
    ? `${sticky ? "sticky top-[var(--ns-header-offset)] z-30" : ""} w-full min-w-0 max-w-full border-b border-border bg-white/95 backdrop-blur md:rounded-xl md:border md:shadow-sm`
    : `${sticky ? "sticky top-[var(--ns-header-offset)] z-30" : ""} w-full min-w-0 max-w-full`;

  const itemCls = (act: boolean) => variant === "pill"
    ? `flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition ${act ? "bg-primary text-white shadow-sm" : "border border-border bg-white text-text-muted hover:text-text-strong"}`
    : `relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-4 py-3 text-[13px] font-bold transition ${act ? "text-primary" : "text-text-muted hover:text-primary"}`;

  return (
    <nav className={`${navCls} ${className}`}>
      {/* ظرف اسکرول: block با عرض محدود؛ محتوای فلکس با عرض max-content */}
      <div className="w-full max-w-full overflow-x-auto overflow-y-hidden overscroll-x-contain scrollbar-hide" style={{ WebkitOverflowScrolling: "touch" }}>
        <div ref={stripRef} className={`flex w-max flex-nowrap ${variant === "pill" ? "gap-2 pb-1" : "gap-1 px-2"}`}>
          {items.map((it) => {
            const Icon = it.icon;
            const act = isActive(it);
            const inner = (<>{Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}{it.label}{variant === "underline" && act && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />}</>);
            return mode === "route" ? (
              <Link key={it.id} href={it.href ?? "#"} data-tab={it.id} className={itemCls(act)}>{inner}</Link>
            ) : (
              <a key={it.id} href={`#${it.id}`} data-tab={it.id} onClick={(e) => handleClick(e, it)} className={itemCls(act)}>{inner}</a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
