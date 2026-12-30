import type { ElementType } from "react";
import Breadcrumb, { type Crumb } from "./Breadcrumb";

interface StaticHeroProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: ElementType;
  breadcrumb: Crumb[];
}

export default function StaticHero({
  eyebrow = "سفر بعدی ایرانیان",
  title,
  subtitle,
  icon: Icon,
  breadcrumb,
}: StaticHeroProps) {
  return (
    <section className="ns-container pt-6 md:pt-10 pb-6 md:pb-8">
      <Breadcrumb items={breadcrumb} />

      <div className="flex items-start gap-4">
        {Icon && (
          <div className="hidden sm:flex w-14 h-14 rounded-2xl bg-primary-lightest items-center justify-center shrink-0">
            <Icon className="w-7 h-7 text-primary" />
          </div>
        )}
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="h-px w-6 bg-primary" />
            <span className="text-xs font-bold text-primary tracking-wide">{eyebrow}</span>
          </div>
          <h1 className="text-2xl md:text-4xl font-extrabold text-text-strong leading-tight mb-2">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm md:text-base text-text-muted max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}