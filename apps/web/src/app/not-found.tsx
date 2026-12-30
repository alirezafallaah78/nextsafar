import Link from "next/link";
import type { Metadata } from "next";
import Logo from "@/components/layout/Header/Logo";
import { Home, Search, ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "صفحه یافت نشد | سفر بعدی ایرانیان",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="ns-container min-h-[70vh] flex items-center justify-center py-16">
      <div className="text-center max-w-lg mx-auto">
        {/* عدد 404 بزرگ */}
        <div
          className="text-[8rem] md:text-[12rem] font-black leading-none tracking-tight mb-4"
          style={{
            background: "linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          ۴۰۴
        </div>

        {/* متن */}
        <h1 className="text-2xl md:text-3xl font-extrabold text-text-strong mb-3">
          صفحه‌ای که دنبالش بودید پیدا نشد
        </h1>
        <p className="text-sm md:text-base text-text-muted leading-relaxed mb-8">
          ممکن است آدرس اشتباه وارد شده باشد یا این صفحه حذف شده باشد.
          از صفحه اصلی شروع کنید یا مقصد مورد نظر خود را جستجو کنید.
        </p>

        {/* دکمه‌ها */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="ns-btn ns-btn-primary w-full sm:w-auto"
          >
            <Home className="w-4 h-4" />
            بازگشت به صفحه اصلی
          </Link>
          <Link
            href="/search"
            className="ns-btn ns-btn-outline w-full sm:w-auto"
          >
            <Search className="w-4 h-4" />
            جستجو در سایت
          </Link>
        </div>

        {/* لینک‌های محبوب */}
        <div className="mt-10 pt-8 border-t border-border">
          <p className="text-xs font-bold text-text-muted uppercase tracking-wide mb-3">
            پرطرفدارترین‌ها
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { href: "/hotels", label: "هتل‌ها" },
              { href: "/flights", label: "پروازها" },
              { href: "/tours", label: "تورها" },
              { href: "/visas", label: "ویزا" },
              { href: "/destinations", label: "مقاصد" },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="ns-chip text-xs"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}