"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ChevronDown, ChevronLeft, ChevronRight, LogOut } from "lucide-react"

import { cn } from "@/lib/utils"
import { Logo } from "./logo"
import { Button } from "@/components/ui/button"
import { navSections, type NavItem } from "@/config/nav"
import { auth } from "@/lib/auth"
import api from "@/lib/api"

interface SidebarProps {
  className?: string
  onNavigate?: () => void
}

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)
  const [leadsCount, setLeadsCount] = useState(0)

  // گرفتن تعداد لیدهای جدید
  useEffect(() => {
    let alive = true
    api.get("/admin/leads", { params: { page: 1, limit: 1, status: "NEW" } })
      .then((r) => { if (alive) setLeadsCount(r.data?.meta?.total ?? 0) })
      .catch(() => {})
    return () => { alive = false }
  }, [pathname]) // هر بار که صفحه عوض شود دوباره چک کن

  const isActive = (href: string) => {
    const exactMatchRoutes = ["/dashboard", "/users"]
    if (exactMatchRoutes.includes(href)) return pathname === href
    return pathname === href || pathname.startsWith(href + "/")
  }

  const hasActiveChild = (item: NavItem) =>
    !!item.children?.some((c) => isActive(c.href))

  /* ─── زیرمنوهای باز (خودکار وقتی فرزند فعال است) ─── */
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const s = new Set<string>()
    for (const sec of navSections)
      for (const it of sec.items)
        if (it.children?.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"))) s.add(it.href)
    return s
  })

  useEffect(() => {
    setExpanded((prev) => {
      const next = new Set(prev)
      for (const sec of navSections)
        for (const it of sec.items)
          if (it.children?.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"))) next.add(it.href)
      return next
    })
  }, [pathname])

  const toggle = (href: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(href) ? next.delete(href) : next.add(href)
      return next
    })

  const handleLogout = async () => {
    await auth.logout()
    router.push("/login")
  }

  // بج داینامیک: برای leads از API، برای بقیه از config
  const getBadge = (item: NavItem): number | string | undefined => {
    if (item.href === "/leads") return leadsCount > 0 ? leadsCount : undefined
    return item.badge
  }

  /* ─── ردیف ساده (بدون فرزند یا حالت جمع‌شده) ─── */
  const renderSimpleLink = (item: NavItem, active: boolean) => {
    const Icon = item.icon
    const badge = getBadge(item)
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        className={cn(
          "group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-all hover:text-white",
          active
            ? "bg-primary text-primary-foreground shadow-sm"
            : "text-muted-foreground hover:bg-accent hover:text-foreground",
          collapsed && "justify-center px-2"
        )}
        title={collapsed ? item.title : undefined}
      >
        <Icon className={cn("h-5 w-5 flex-shrink-0", active && "scale-110")} />
        {!collapsed && (
          <>
            <span className="flex-1 truncate">{item.title}</span>
            {badge && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-bold",
                  active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary"
                )}
              >
                {badge}
              </span>
            )}
          </>
        )}
      </Link>
    )
  }

  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-l border-border bg-card transition-all duration-300",
        collapsed ? "w-20" : "w-64",
        className
      )}
    >
      {/* Header */}
      <div className="flex h-[60px] items-center justify-between border-b border-border px-4">
        {!collapsed && <Logo size="sm" />}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className={cn("h-8 w-8 hover:bg-accent rotate-180", collapsed && "mx-auto")}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {navSections.map((section) => (
          <div key={section.title} className="mb-6">
            {!collapsed && (
              <h3 className="mb-2 flex items-center gap-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {section.icon && <section.icon className="h-3.5 w-3.5 text-primary/70" />}
                {section.title}
              </h3>
            )}

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon
                const childActive = hasActiveChild(item)
                const active = isActive(item.href) && !childActive

                /* بدون فرزند یا سایدبار جمع‌شده → لینک ساده */
                if (!item.children?.length || collapsed) {
                  return renderSimpleLink(item, isActive(item.href))
                }

                const open = expanded.has(item.href)

                return (
                  <div key={item.href}>
                    {/* ردیف والد: لینک + فلش زیرمنو */}
                    <div
                      className={cn(
                        "group flex items-center rounded-md transition-all",
                        active
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : childActive
                            ? "bg-accent text-foreground"
                            : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-sm font-medium hover:text-white transition-all"
                      >
                        <Icon className={cn("h-5 w-5 flex-shrink-0", active && "scale-110")} />
                        <span className="flex-1 truncate">{item.title}</span>
                        {getBadge(item) && (
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-bold",
                              active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary"
                            )}
                          >
                            {getBadge(item)}
                          </span>
                        )}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggle(item.href)}
                        aria-label={open ? "بستن زیرمنو" : "باز کردن زیرمنو"}
                        aria-expanded={open}
                        className="px-2.5 py-2.5 opacity-70 transition hover:opacity-100"
                      >
                        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                      </button>
                    </div>

                    {/* زیرمنو */}
                    {open && (
                      <div className="mt-1 space-y-1 ms-4 border-s border-border/60 ps-2">
                        {item.children.map((child) => {
                          const cActive = isActive(child.href)
                          const ChildIcon = child.icon
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={onNavigate}
                              className={cn(
                                "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-all",
                                cActive
                                  ? "bg-primary text-primary-foreground shadow-sm"
                                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
                              )}
                            >
                              {ChildIcon && <ChildIcon className="h-4 w-4 flex-shrink-0" />}
                              <span className="flex-1 truncate">{child.title}</span>
                              {child.badge && (
                                <span
                                  className={cn(
                                    "rounded-full px-2 py-0.5 text-[10px] font-bold",
                                    cActive ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary"
                                  )}
                                >
                                  {child.badge}
                                </span>
                              )}
                            </Link>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-border p-3">
        <button
          onClick={handleLogout}
          className={cn(
            "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-destructive transition hover:bg-destructive/10",
            collapsed && "justify-center px-2"
          )}
        >
          <LogOut className="h-5 w-5" />
          {!collapsed && <span>خروج از حساب</span>}
        </button>
      </div>
    </aside>
  )
}
