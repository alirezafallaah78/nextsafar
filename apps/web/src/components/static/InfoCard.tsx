import type { ElementType, ReactNode } from "react";

interface InfoCardProps {
  icon: ElementType;
  title: string;
  children: ReactNode;
  href?: string;
  actionLabel?: string;
}

export default function InfoCard({ icon: Icon, title, children, href, actionLabel }: InfoCardProps) {
  return (
    <div className="ns-card p-5 flex flex-col">
      <div className="w-11 h-11 rounded-xl bg-primary-lightest flex items-center justify-center mb-3">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <h3 className="text-sm font-extrabold text-text-strong mb-1.5">{title}</h3>
      <div className="text-xs text-text-muted leading-6 flex-1">{children}</div>
      {href && (
        <a
          href={href}
          className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary-dark transition-colors"
        >
          {actionLabel ?? "مشاهده"}
        </a>
      )}
    </div>
  );
}