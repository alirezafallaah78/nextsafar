"use client";
import { LayoutDashboard, CreditCard, Stamp, Heart, Wallet, Settings } from "lucide-react";
import UserAvatar from "@/components/ui/UserAvatar";
import TabsNav, { type TabItem } from "@/components/shared/common/TabsNav";
import type { AuthUser } from "@/lib/auth/session";

const ITEMS: TabItem[] = [
  { id: "dashboard", href: "/account", label: "داشبورد", icon: LayoutDashboard, exact: true },
  { id: "bookings", href: "/account/bookings", label: "رزروها", icon: CreditCard },
  { id: "visa", href: "/account/visa", label: "درخواست‌های ویزا", icon: Stamp },
  { id: "favorites", href: "/account/favorites", label: "علاقه‌مندی‌ها", icon: Heart },
  { id: "wallet", href: "/account/wallet", label: "کیف پول و واریزی‌ها", icon: Wallet },
  { id: "settings", href: "/account/settings", label: "تنظیمات", icon: Settings },
];

export default function AccountShell({ user, children }: { user: AuthUser; children: React.ReactNode }) {
  return (
    <div className="ns-container ns-account py-6 md:py-10">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* سایدبار دسکتاپ */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="ns-card sticky top-[calc(var(--ns-header-offset)+1rem)] p-4">
            <div className="mb-4 flex items-center gap-3 border-b border-divider pb-4">
              <UserAvatar src={user.avatar} className="h-11 w-11 ring-2 ring-primary/20" />
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-text-strong">{user.display_name}</div>
                <div className="truncate text-[12px] text-text-muted" dir="ltr">{user.phone || user.email || ""}</div>
              </div>
            </div>
            <TabsNav items={ITEMS} mode="route" orientation="vertical" />
          </div>
        </aside>

        {/* تب‌های موبایل — اسکرول افقی واقعی */}
        <div className="min-w-0 lg:hidden">
          <TabsNav items={ITEMS} mode="route" variant="pill" />
        </div>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
