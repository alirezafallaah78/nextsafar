import Link from "next/link";
import { ChevronLeft, type LucideIcon } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href: string;
  icon?: LucideIcon;
}

/** بردکرامپ یکپارچه سایت — استایل مرجع: صفحه هتل (HotelHeader) */
export default function BreadcrumbNav({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav
      aria-label="مسیر"
      className="w-full flex items-center justify-between flex-wrap gap-2 mb-5 md:mb-6 px-4 md:px-5 py-2.5 md:py-3 rounded-[10px] md:rounded-lg bg-gradient-to-l from-primary/5 via-bg-sec/50 to-bg-sec/80 border border-border/60 shadow-sm"
    >
      <div className="flex items-center flex-wrap gap-1.5 md:gap-2 min-w-0">
        {items.map((item, i) => {
          const Icon = item.icon;
          const isLast = i === items.length - 1;
          return (
            <div key={`${item.label}-${i}`} className="flex items-center gap-1.5 md:gap-2 min-w-0">
              {i > 0 && (
                <span className="text-text-subtle/40 shrink-0">
                  <ChevronLeft className="w-2.5 h-2.5 md:w-3 md:h-3" />
                </span>
              )}
              {isLast ? (
                <span
                  aria-current="page"
                  className="inline-flex items-center gap-1.5 px-2 md:px-2.5 py-0.5 md:py-1 rounded-md bg-primary/10 border border-primary/20 text-xs md:text-sm font-bold text-primary truncate max-w-[160px] md:max-w-none"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1 md:gap-1.5 px-1.5 md:px-2 py-0.5 md:py-1 rounded-md text-xs md:text-sm font-medium text-text-muted hover:text-primary hover:bg-primary/5 transition shrink-0"
                >
                  {Icon && <Icon className="w-3 h-3 md:w-3.5 md:h-3.5 text-primary" />}
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.label.split(" ")[0]}</span>
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
