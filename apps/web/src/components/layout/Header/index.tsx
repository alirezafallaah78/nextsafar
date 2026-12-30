"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import Logo from "./Logo";
import MainMenu from "./MainMenu";
import HeaderSearch from "./HeaderSearch";
import UserMenu from "./UserMenu";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { MenuItem } from "@/types/menu";
import { ASSISTANT_OPEN_EVENT } from "@/components/layout/MobileDock/assistant-bridge";

// ✅ Dynamic import برای کامپوننت‌های سنگین و فقط-موبایل
const MobileMenu = dynamic(() => import("./MobileMenu"), {
  ssr: false,
  loading: () => (
    <div className="md:hidden flex items-center justify-center w-10 h-10">
      <div className="w-5 h-5 border-2 border-border border-t-primary rounded-full animate-spin" />
    </div>
  ),
});

const AssistantDrawer = dynamic(
  () => import("@/components/assistant/AssistantDrawer"),
  { ssr: false, loading: () => null }
);

interface HeaderProps {
  mainMenuItems: MenuItem[];
  secMenuItems: MenuItem[];
  mobileMenuItems?: MenuItem[];
  siteName?: string;
  siteNameEn?: string;
}

export default function Header({
  mainMenuItems,
  secMenuItems,
  mobileMenuItems = [],
  siteName,
  siteNameEn,
}: HeaderProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);

  const isMobile = useMediaQuery("(max-width: 1023px)", { defaultMatches: false });

  const isHome = pathname === "/";

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 260);
          ticking = false;
        });
        ticking = true;
      }
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const showSecondRow =
    secMenuItems.length > 0 && !isMobile && (!isHome || scrolled);

  const handleAiTripClick = () => setShowAssistant(true);
  const handleCloseModal = () => setShowAssistant(false);
  useEffect(() => {
    const onOpen = () => setShowAssistant(true);
    window.addEventListener(ASSISTANT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(ASSISTANT_OPEN_EVENT, onOpen);
  }, []);

  return (
    <>
      <header className="sticky top-3 z-50">
        <div className="ns-container">
          {/* سطر اول */}
          <div
            className={`border border-border bg-white transition-all duration-300 px-4 ${
              showSecondRow ? "rounded-t-lg rounded-b-none" : "rounded-lg"
            }`}
          >
            <div className="flex items-center justify-between h-16 lg:h-[72px] gap-3 lg:gap-4">
              {/* راست: لوگو */}
              <div className="flex-shrink-0">
                <Logo name={siteName} nameEn={siteNameEn} />
              </div>

              {/* وسط: منوی اصلی (فقط دسکتاپ) */}
              <div
                className={`hidden lg:flex flex-1 min-w-0 transition-all duration-300 ${
                  scrolled ? "justify-start" : "justify-center"
                }`}
              >
                <MainMenu
                  items={mainMenuItems}
                  variant="primary"
                  onAiTripClick={handleAiTripClick}
                />
              </div>

              {/* چپ: جستجو + کاربر + منوی موبایل */}
              <div className="flex items-center gap-2 shrink-0">
                <HeaderSearch desktopBoxVisible={scrolled} />
                <UserMenu />
                {/* ✅ MobileMenu با props جدید */}
                {isMobile && (
                  <MobileMenu
                    mainMenuItems={mainMenuItems}
                    secMenuItems={secMenuItems}
                    mobileMenuItems={mobileMenuItems}
                    onAiTripClick={handleAiTripClick}
                  />
                )}
              </div>
            </div>
          </div>

          {/* سطر دوم: منوی دسته‌ها */}
          {showSecondRow && (
            <div className="border border-t-0 border-border bg-surface rounded-b-lg bg-gradient-to-l from-primary/5 via-bg-sec/50 to-bg-sec/80">
              <nav className="flex items-center gap-1 py-2 overflow-x-auto scrollbar-hide px-2">
                {secMenuItems.map((item) => (
                  <Link
                    key={item.id}
                    href={item.url}
                    className="px-3 py-1.5 rounded-md text-sm font-medium text-text-muted hover:text-primary-dark hover:bg-primary-lightest transition-colors whitespace-nowrap"
                  >
                    {item.title}
                  </Link>
                ))}
              </nav>
            </div>
          )}
        </div>
      </header>

      {showAssistant && <AssistantDrawer onClose={handleCloseModal} />}
    </>
  );
}