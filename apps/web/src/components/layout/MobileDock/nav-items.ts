import { Home, LayoutGrid, Luggage, User, type LucideIcon } from "lucide-react";

export interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  action?: "services";
}

/** گزینه A — خانه / خدمات(شیت) / سفرهای من / من */
export const NAV_ITEMS: NavItem[] = [
  { key: "home", label: "خانه", href: "/", icon: Home },
  { key: "services", label: "خدمات", icon: LayoutGrid, action: "services" },
  { key: "trips", label: "سفرهای من", href: "/account/bookings", icon: Luggage },
  { key: "me", label: "من", href: "/account", icon: User },
];