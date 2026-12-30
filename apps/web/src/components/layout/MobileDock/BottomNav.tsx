"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { NAV_ITEMS } from "./nav-items";
import { useMobileDock } from "./use-mobile-dock";

export default function BottomNav() {
  const pathname = usePathname();
  const { servicesOpen, openServices } = useMobileDock();

  const isActive = (href?: string, action?: string) => {
    if (action === "services") return servicesOpen;
    if (!href) return false;
    return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <nav className="ns-dock-nav" aria-label="ناوبری پایین">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.href, item.action);
        const Icon = item.icon;
        const inner = (
          <>
            {active && (
              <motion.span
                layoutId="ns-dock-active"
                className="ns-dock-nav-indicator"
                transition={{ type: "spring", damping: 30, stiffness: 400 }}
              />
            )}
            <Icon className={`relative z-10 w-[22px] h-[22px] ${active ? "text-primary" : "text-text-muted"}`} />
            <span className={`relative z-10 text-[10px] font-bold leading-none ${active ? "text-primary-dark" : "text-text-muted"}`}>
              {item.label}
            </span>
          </>
        );

        return item.action === "services" ? (
          <button
            key={item.key}
            type="button"
            onClick={openServices}
            aria-expanded={servicesOpen}
            className="ns-dock-nav-item"
            aria-current={active ? "page" : undefined}
          >
            {inner}
          </button>
        ) : (
          <Link
            key={item.key}
            href={item.href!}
            className="ns-dock-nav-item"
            aria-current={active ? "page" : undefined}
          >
            {inner}
          </Link>
        );
      })}
    </nav>
  );
}