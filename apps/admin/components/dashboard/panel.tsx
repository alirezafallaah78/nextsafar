import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

interface PanelProps {
  title?: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  icon?: LucideIcon
}

export function Panel({ title, description, action, children, className, icon: Icon }: PanelProps) {
  return (
    <section className={cn("overflow-hidden rounded-lg border border-border bg-card shadow-card", className)}>
      <div className="flex items-start justify-between gap-4 border-b border-border p-5">
        <div className="flex items-start gap-3">
          {Icon && (
            <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-primary/10">
              <Icon className="h-5 w-5 text-primary" />
            </span>
          )}
          <div>
            <h2 className="text-lg font-bold text-card-foreground">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            )}
          </div>
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
      <div className="p-4">{children}</div>
    </section>
  )
}
