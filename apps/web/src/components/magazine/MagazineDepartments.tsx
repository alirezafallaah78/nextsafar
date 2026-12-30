import Link from "next/link";
import { BookOpen, Newspaper, NotebookPen, ArrowLeft, type LucideIcon } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";

type Dept = {
  key: string; href: string | null; icon: LucideIcon; title: string; desc: string;
  accent: "primary" | "tour" | "neutral"; status: "active" | "soon"; count?: number;
};

/** برای افزودن بخش جدید در آینده، فقط یک آبجکت به این آرایه اضافه کنید. */
export default function MagazineDepartments({ guideCount, newsCount }: { guideCount: number; newsCount: number }) {
  const departments: Dept[] = [
    { key: "guide", href: "/magazine/guide", icon: BookOpen, title: "راهنمای سفر",
      desc: "راهنمای کامل شهرها و کشورهای مختلف؛ جاذبه‌ها، هزینه‌ها، بهترین زمان سفر و نکته‌های کاربردی.",
      accent: "primary", status: "active", count: guideCount },
    { key: "news", href: "/magazine/news", icon: Newspaper, title: "اخبار گردشگری",
      desc: "تازه‌های دنیای سفر، پرواز، هتل و ویزا؛ به‌همراه نرخ روز ارز مسافرتی.",
      accent: "tour", status: "active", count: newsCount },
    { key: "memories", href: null, icon: NotebookPen, title: "خاطرات سفر",
      desc: "سفرنامه‌ها و تجربه‌های واقعی مسافران؛ به‌زودی می‌توانید خاطرهٔ سفر خودتان را بنویسید و منتشر کنید.",
      accent: "neutral", status: "soon" },
  ];

  const accentBar = { primary: "from-primary to-primary-dark", tour: "from-tour to-tour-hover", neutral: "from-border to-divider" };
  const iconBox = { primary: "bg-primary-lightest text-primary", tour: "bg-tour/10 text-tour", neutral: "bg-bg-sec text-text-subtle" };

  return (
    <section>
      <div className="mb-5 flex items-center justify-between gap-3 md:mb-6">
        <h2 className="ns-section-title !mb-0">بخش‌های مجله</h2>
        <span className="text-[11px] text-text-muted md:text-xs">بخش‌های جدید به‌زودی اضافه می‌شوند</span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-5">
        {departments.map((d) => {
          const Icon = d.icon; const soon = d.status === "soon";
          const inner = (
            <>
              <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-l ${accentBar[d.accent]}`} />
              <div className="flex items-start gap-4">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBox[d.accent]} ${soon ? "" : "group-hover:scale-110"} transition-transform`}>
                  <Icon className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-text-strong md:text-lg">{d.title}</h3>
                    {soon && <span className="ns-badge ns-badge-warning">به‌زودی</span>}
                  </div>
                  <p className="mt-1.5 text-xs leading-6 text-text-muted md:text-sm">{d.desc}</p>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between">
                {soon
                  ? <span className="text-[11px] text-text-subtle">در حال توسعه</span>
                  : <span className="ns-badge ns-badge-primary">{faDigits(d.count ?? 0)} مطلب</span>}
                {!soon && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                    ورود به بخش <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                  </span>
                )}
              </div>
            </>
          );
          return soon ? (
            <div key={d.key} aria-disabled className="relative overflow-hidden rounded-2xl border border-dashed border-border bg-bg-sec/40 p-5 md:p-6">{inner}</div>
          ) : (
            <Link key={d.key} href={d.href!} className="group relative overflow-hidden rounded-2xl border border-border bg-white p-5 transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-card-hover md:p-6">{inner}</Link>
          );
        })}
      </div>
    </section>
  );
}
