import Link from "next/link";
import { ChevronLeft, type LucideIcon } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  /** آیتم آخر (صفحه فعلی) لینک ندارد — اختیاری؛ بدون href هم span می‌شود */
  href?: string;
  icon?: LucideIcon;
}

/** بردکرامپ یکپارچه سایت — موبایل: تک‌خط با اسکرول افقی؛ دسکتاپ: wrap */
export default function BreadcrumbNav({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav
      aria-label="مسیر"
      className="w-full flex items-center mb-5 md:mb-6 px-4 md:px-5 py-2.5 md:py-3 rounded-[10px] md:rounded-lg bg-gradient-to-l from-primary/5 via-bg-sec/50 to-bg-sec/80 border border-border/60 shadow-sm overflow-x-auto md:overflow-visible scrollbar-hide"
    >
      <div className="flex items-center flex-nowrap md:flex-wrap gap-1.5 md:gap-2">
        {items.map((item, i) => {
          const Icon = item.icon;
          const isLast = i === items.length - 1;
          return (
            <div key={`${item.label}-${i}`} className="flex items-center gap-1.5 md:gap-2 shrink-0">
              {i > 0 && (
                <span className="text-text-subtle/40 shrink-0">
                  <ChevronLeft className="w-2.5 h-2.5 md:w-3 md:h-3" />
                </span>
              )}
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className="inline-flex items-center gap-1.5 px-2 md:px-2.5 py-0.5 md:py-1 rounded-md bg-primary/10 border border-primary/20 text-xs md:text-sm font-bold text-primary whitespace-nowrap"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1 md:gap-1.5 px-1.5 md:px-2 py-0.5 md:py-1 rounded-md text-xs md:text-sm font-medium text-text-muted hover:text-primary hover:bg-primary/5 transition shrink-0 whitespace-nowrap"
                >
                  {Icon && <Icon className="w-3 h-3 md:w-3.5 md:h-3.5 text-primary" />}
                  <span>{item.label}</span>
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
