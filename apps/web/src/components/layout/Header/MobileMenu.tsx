"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  Sparkles,
  Home,
  Plane,
  BedDouble,
  Backpack,
  Stamp,
  MapPin,
  UtensilsCrossed,
  Newspaper,
  BookOpen,
  Stethoscope,
  ChevronDown,
  User,
  Phone,
  Mail,
  Compass,
  LogOut,
  UserCircle,
  CreditCard,
  Settings,
  ArrowLeft,
  Headphones,
  Building2,
  FileText,
  Shield,
  PlaneTakeoff,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { MenuItem } from "@/types/menu";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useAuthModal } from "@/lib/auth/AuthModalProvider";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { useFocusTrap } from "@/hooks/use-focus-trap";
import UserAvatar from "@/components/ui/UserAvatar";
import Logo from "./Logo";

interface MobileMenuProps {
  mainMenuItems: MenuItem[];
  secMenuItems: MenuItem[];
  mobileMenuItems?: MenuItem[];
  onAiTripClick?: () => void;
}

/* ═══ نگاشت آیکون بر اساس URL ═══ */
const URL_ICON_MAP: Record<string, any> = {
  "/": Home,
  "/flights": Plane,
  "/hotels": BedDouble,
  "/tours": Backpack,
  "/visas": Stamp,
  "/destinations": MapPin,
  "/travel-guides": BookOpen,
  "/travelguide": BookOpen,
  "/airports": PlaneTakeoff,
  "/airport": PlaneTakeoff,
  "/restaurants": UtensilsCrossed,
  "/restaurant": UtensilsCrossed,
  "/hospitals": Stethoscope,
  "/hospital": Stethoscope,
  "/travel-news": Newspaper,
  "/travelnews": Newspaper,
  "/about-us": Building2,
  "/about": Building2,
  "/contact-us": Phone,
  "/contact": Phone,
  "/terms": FileText,
  "/privacy": Shield,
};

function getIconForUrl(url: string) {
  return URL_ICON_MAP[url] ?? Compass;
}

/* ═══ صفحات استاتیک که همیشه در منوی موبایل هستند ═══ */
const STATIC_PAGES: MenuItem[] = [
  { id: 9001, title: "درباره ما", url: "/about-us" },
  { id: 9002, title: "تماس با ما", url: "/contact-us" },
  { id: 9003, title: "قوانین و مقررات", url: "/terms" },
  { id: 9004, title: "حریم خصوصی", url: "/privacy" },
];

/* ═══ ردیف منو با زیرمنوی آکاردئونی ═══ */
function MenuRow({
  item,
  onNavigate,
  index,
}: {
  item: MenuItem;
  onNavigate: () => void;
  index: number;
}) {
  const [open, setOpen] = useState(false);
  const Icon = getIconForUrl(item.url);
  const kids = item.children ?? [];
  const hasKids = kids.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3 }}
    >
      <div className="flex items-center gap-1">
        <Link
          href={item.url}
          onClick={onNavigate}
          className="flex flex-1 min-w-0 items-center gap-3 px-3 py-3 rounded-xl hover:bg-white hover:shadow-sm transition-all group"
        >
          <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 text-primary flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:shadow-md group-hover:from-primary/20 group-hover:to-primary/10 transition-all">
            <Icon className="w-5 h-5" />
          </span>
          <span className="flex-1 text-sm font-semibold text-text-strong group-hover:text-primary transition-colors truncate">
            {item.title}
          </span>
        </Link>
        {hasKids && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={`زیرمنوی ${item.title}`}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-text-muted hover:bg-white hover:text-primary transition shrink-0 cursor-pointer"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-300 ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {hasKids && open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <ul className="ms-6 ps-4 border-s-2 border-primary/25 space-y-0.5 py-2 mb-2">
              {kids.map((c, i) => (
                <motion.li
                  key={c.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Link
                    href={c.url}
                    onClick={onNavigate}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-text-muted hover:bg-white hover:text-primary-dark transition"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/50 shrink-0" />
                    <span className="truncate">{c.title}</span>
                  </Link>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function MobileMenu({
  mainMenuItems,
  secMenuItems,
  mobileMenuItems,
  onAiTripClick,
}: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { open: openModal } = useAuthModal();

  // ✅ ترکیب منوها برای موبایل
  // اگر mobileMenuItems از WP آمد، استفاده کن
  // وگرنه: main + sec + static pages
  const combinedItems: MenuItem[] = mobileMenuItems && mobileMenuItems.length > 0
    ? mobileMenuItems
    : [...mainMenuItems, ...secMenuItems, ...STATIC_PAGES];

  const handleClose = () => setOpen(false);
  const handleAiTripClick = () => {
    handleClose();
    onAiTripClick?.();
  };

  /* قفل اسکرول + focus trap */
  useScrollLock(open);
  const drawerRef = useFocusTrap<HTMLDivElement>(open);

  /* ESC */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // دسته‌بندی منو
  const serviceItems = combinedItems.filter(item =>
    ["/", "/flights", "/hotels", "/tours", "/visas", "/destinations",
     "/airports", "/restaurants", "/hospitals", "/travel-guides", "/travel-news",
     "/flight", "/hotel", "/tour", "/visa", "/destination",
     "/airport", "/restaurant", "/hospital", "/travelguide", "/travelnews"
    ].includes(item.url)
  );
  const guideItems = combinedItems.filter(item => !serviceItems.includes(item));

  return (
    <>
      {/* ═══ دکمه همبرگر — فقط موبایل ═══ */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="lg:hidden flex items-center justify-center w-10 h-10 rounded-lg text-text-strong hover:bg-primary-lightest/50 transition cursor-pointer"
        aria-label="منو"
        aria-expanded={open}
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* ═══ کشوی تمام‌عرض ═══ */}
      <AnimatePresence>
        {open && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={handleClose}
              className="fixed inset-0 z-[600] bg-black/60 backdrop-blur-sm"
            />

            {/* Drawer */}
            <motion.div
              ref={drawerRef}
              tabIndex={-1}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="منوی اصلی"
              className="fixed inset-y-0 start-0 z-[601] w-full max-w-sm bg-white shadow-2xl overflow-y-auto outline-none"
            >
              {/* ═══ هدر کشو با لوگو ═══ */}
              <div className="sticky top-0 bg-white/95 backdrop-blur-md border-b border-border/50 z-10">
                <div className="flex items-center justify-between px-4 h-16">
                  <Link
                    href="/"
                    onClick={handleClose}
                    className="flex items-center gap-2.5 group"
                  >
                    <div className="flex-shrink-0">
                      <Logo link={false} />
                    </div>
                    <div>
                      <div className="font-extrabold text-sm text-text-strong leading-tight mb-1">
                        سفر بعدی ایرانیان
                      </div>
                      <div className="text-[10px] text-text-muted">
                        Next Safar Iranian
                      </div>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="flex items-center justify-center w-10 h-10 rounded-lg text-text-strong hover:bg-bg-sec transition cursor-pointer"
                    aria-label="بستن"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-4 pb-8 space-y-4">
                {/* ═══ وضعیت کاربر ═══ */}
                {user ? (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="rounded-2xl bg-gradient-to-br from-primary via-primary-dark to-primary overflow-hidden shadow-xl relative"
                  >
                    <div className="absolute top-0 end-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16" />
                    <div className="absolute bottom-0 start-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12" />

                    <div className="relative p-4">
                      <div className="flex items-center gap-3 mb-4">
                        <UserAvatar
                          src={user.avatar}
                          className="w-14 h-14 ring-4 ring-white/30 shadow-lg"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-base text-white truncate">
                            {user.display_name}
                          </div>
                          {user.phone && (
                            <div className="text-xs text-white/80 truncate" dir="ltr">
                              {user.phone}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        <Link
                          href="/account"
                          onClick={handleClose}
                          className="flex flex-col items-center gap-1 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm transition-all"
                        >
                          <UserCircle className="w-5 h-5 text-white" />
                          <span className="text-[11px] text-white font-medium">داشبورد</span>
                        </Link>
                        <Link
                          href="/account/bookings"
                          onClick={handleClose}
                          className="flex flex-col items-center gap-1 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm transition-all"
                        >
                          <CreditCard className="w-5 h-5 text-white" />
                          <span className="text-[11px] text-white font-medium">رزروها</span>
                        </Link>
                        <Link
                          href="/account/settings"
                          onClick={handleClose}
                          className="flex flex-col items-center gap-1 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm transition-all"
                        >
                          <Settings className="w-5 h-5 text-white" />
                          <span className="text-[11px] text-white font-medium">تنظیمات</span>
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await logout();
                          handleClose();
                        }}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white font-medium text-sm transition cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        خروج از حساب
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        openModal("phone");
                      }}
                      className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-l from-primary to-primary-dark text-white font-bold text-sm hover:shadow-xl hover:shadow-primary/30 transition-all cursor-pointer group relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-white/20 translate-x-full group-hover:translate-x-0 transition-transform duration-500" />
                      <User className="w-5 h-5 relative z-10" />
                      <span className="relative z-10">ورود / ثبت‌نام</span>
                      <ArrowLeft className="w-4 h-4 rtl:rotate-180 relative z-10 group-hover:-translate-x-1 transition-transform" />
                    </button>
                  </motion.div>
                )}

                {/* ✨ سفر هوشمند */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                >
                  <button
                    type="button"
                    onClick={handleAiTripClick}
                    className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 border-2 border-amber-200 hover:shadow-xl hover:shadow-amber-500/20 hover:border-amber-300 transition-all cursor-pointer group relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-l from-amber-200/0 via-amber-200/20 to-amber-200/0 translate-x-full group-hover:translate-x-0 transition-transform duration-700" />
                    <span className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-lg group-hover:scale-110 group-hover:rotate-12 transition-all relative z-10">
                      <Sparkles className="w-6 h-6" />
                    </span>
                    <span className="flex-1 text-start relative z-10">
                      <div className="text-sm font-bold text-amber-900 mb-0.5">برنامه سفر با AI</div>
                      <div className="text-[11px] text-amber-700 leading-4">در کمتر از ۱ دقیقه برنامه سفر بساز</div>
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-bold shadow-md relative z-10 animate-pulse">
                      جدید
                    </span>
                  </button>
                </motion.div>

                {/* ═══ منوی خدمات ═══ */}
                {serviceItems.length > 0 && (
                  <motion.nav
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="rounded-2xl bg-white/80 backdrop-blur-sm border border-border/50 p-2 shadow-sm"
                    aria-label="منوی خدمات"
                  >
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-border/50 mb-1">
                      <div className="w-1 h-4 bg-primary rounded-full" />
                      <h3 className="text-xs font-bold text-text-strong uppercase tracking-wide">
                        خدمات
                      </h3>
                    </div>
                    {serviceItems.map((item, idx) => (
                      <MenuRow
                        key={item.id}
                        item={item}
                        onNavigate={handleClose}
                        index={idx}
                      />
                    ))}
                  </motion.nav>
                )}

                {/* ═══ راهنما و اطلاعات ═══ */}
                {guideItems.length > 0 && (
                  <motion.nav
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.25 }}
                    className="rounded-2xl bg-white/80 backdrop-blur-sm border border-border/50 p-2 shadow-sm"
                    aria-label="راهنما و اطلاعات"
                  >
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-border/50 mb-1">
                      <div className="w-1 h-4 bg-secondary rounded-full" />
                      <h3 className="text-xs font-bold text-text-strong uppercase tracking-wide">
                        اطلاعات
                      </h3>
                    </div>
                    {guideItems.map((item, idx) => (
                      <MenuRow
                        key={item.id}
                        item={item}
                        onNavigate={handleClose}
                        index={idx + serviceItems.length}
                      />
                    ))}
                  </motion.nav>
                )}

                {/* ═══ پشتیبانی ═══ */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="rounded-2xl bg-gradient-to-br from-sky-50 via-blue-50 to-cyan-50 border border-sky-200 p-4"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-md">
                      <Headphones className="w-4.5 h-4.5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-sky-900">پشتیبانی ۲۴/۷</h3>
                      <p className="text-[10px] text-sky-700">همیشه در کنار شما هستیم</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <a
                      href="tel:02182801754"
                      dir="ltr"
                      className="flex items-center justify-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/70 hover:bg-white text-sky-800 hover:text-sky-900 font-medium text-sm transition shadow-sm"
                    >
                      <Phone className="w-4 h-4 text-sky-600" />
                      <span className="font-bold">021-8280 1754</span>
                    </a>
                    <a
                      href="mailto:info@nextsafar.com"
                      className="flex items-center justify-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/70 hover:bg-white text-sky-800 hover:text-sky-900 font-medium text-sm transition shadow-sm"
                    >
                      <Mail className="w-4 h-4 text-sky-600" />
                      <span className="truncate">info@nextsafar.com</span>
                    </a>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}