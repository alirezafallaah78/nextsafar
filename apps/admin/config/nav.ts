import {
  LayoutDashboard, Plane, Hotel, RefreshCw, MessageSquare, ShoppingCart, CreditCard,
  RotateCcw, Users, UserRound, ShieldCheck, FileText, Files, Bell, Tag, Settings,
  BarChart3, ScrollText, LogIn, FolderTree, Ship, Train, Images, Boxes, Coins,
} from "lucide-react"

export interface NavItem { title: string; href: string; icon: any; badge?: number | string; children?: NavItem[] }
export interface NavSection { title: string; icon?: any; items: NavItem[] }

export const navSections: NavSection[] = [
  { title: "اصلی", icon: LayoutDashboard, items: [
    { title: "داشبورد", href: "/dashboard", icon: LayoutDashboard },
  ]},
  { title: "کاتالوگ", icon: Boxes, items: [
    { title: "تورها", href: "/tours", icon: Plane, children: [
      { title: "دسته‌بندی‌ها و مقاصد", href: "/tours/taxonomies", icon: FolderTree },
    ]},
    { title: "هتل‌ها", href: "/hotels", icon: Hotel },
    { title: "گالری رسانه", href: "/media", icon: Images },
  ]},
  { title: "ناوگان", icon: Ship, items: [
    { title: "کشتی‌های کروز", href: "/tours/ships", icon: Ship },
    { title: "قطارها", href: "/tours/trains", icon: Train },
  ]},
  { title: "فروش", icon: ShoppingCart, items: [
    { title: "درخواست‌ها", href: "/leads", icon: MessageSquare },
    { title: "سفارش‌ها", href: "/orders", icon: ShoppingCart },
    { title: "پرداخت‌ها", href: "/payments", icon: CreditCard },
    { title: "استردادها", href: "/refunds", icon: RotateCcw },
    { title: "صرافی", href: "/exchange", icon: Coins },
    { title: "کدهای تخفیف", href: "/coupons", icon: Tag },
  ]},
  { title: "مشتریان", icon: Users, items: [
    { title: "کاربران", href: "/users", icon: Users },
    { title: "مسافران", href: "/users/passengers", icon: UserRound },
    { title: "نقش‌ها", href: "/users/roles", icon: ShieldCheck },
  ]},
  { title: "ویزا", icon: FileText, items: [
    { title: "پرونده‌های ویزا", href: "/visas/cases", icon: FileText },
  ]},
  { title: "ارتباطات", icon: Bell, items: [
    { title: "اطلاع‌رسانی‌ها", href: "/notifications", icon: Bell },
  ]},
  { title: "سیستم", icon: Settings, items: [
    { title: "صفحات", href: "/pages", icon: Files },
    { title: "گزارش‌ها", href: "/reports", icon: BarChart3 },
    { title: "رادار تقاضا", href: "/reports/demand", icon: BarChart3 },
    { title: "همگام‌سازی وردپرس", href: "/settings/sync", icon: RefreshCw },
    { title: "تنظیمات", href: "/settings", icon: Settings },
    { title: "لاگ عملیات", href: "/logs/operations", icon: ScrollText },
    { title: "لاگ ورود ادمین", href: "/logs/admin", icon: LogIn },
  ]},
]

export function getPageTitle(pathname: string): string {
  for (const section of navSections) for (const item of section.items) {
    if (item.children) for (const child of item.children)
      if (pathname === child.href || pathname.startsWith(child.href + "/")) return child.title
    if (pathname === item.href) return item.title
    if (pathname.startsWith(item.href + "/")) return item.title
  }
  return "داشبورد"
}
