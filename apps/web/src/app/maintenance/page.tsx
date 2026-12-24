import { Wrench } from "lucide-react";
import { getSiteConfig } from "@/lib/api/site-config";

export const dynamic = "force-dynamic";

export default async function MaintenancePage() {
  const cfg = await getSiteConfig();
  return (
    <div className="ns-container min-h-[70vh] flex items-center justify-center py-16">
      <div className="text-center max-w-lg mx-auto">
        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Wrench className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-text-strong mb-3">
          در حال بروزرسانی هستیم
        </h1>
        <p className="text-sm md:text-base text-text-muted leading-relaxed mb-6">
          {cfg.maintenance.message || "سایت در حال بروزرسانی است؛ به‌زودی برمی‌گردیم."}
        </p>
        <p className="text-xs text-text-subtle">
          {cfg.site.name} — از شکیبایی شما سپاسگزاریم.
        </p>
      </div>
    </div>
  );
}
