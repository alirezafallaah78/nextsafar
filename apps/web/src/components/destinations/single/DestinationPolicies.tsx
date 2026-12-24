"use client";

import { Clock, DollarSign, Sun, MapPin, Info, Camera, Users, Building2, Accessibility } from "lucide-react";
import type { Destination } from "@/types/destination";

interface Props {
  destination: Destination;
}

const STRUCTURAL_LABELS: Record<string, string> = {
  opened: "تاسیس / سال ساخت",
  height: "ارتفاع",
  architect: "معمار",
  architectural_styles: "سبک معماری",
  owner: "مالک",
  floor_count: "تعداد طبقات",
  former_names: "نام‌های پیشین",
  structural_system: "سیستم سازه‌ای",
};

export default function DestinationPolicies({ destination }: Props) {
  const structural = Object.entries(destination.structural ?? {})
    .filter(([, v]) => v && v.trim())
    .map(([k, v]) => ({ label: STRUCTURAL_LABELS[k] || k, value: v }));

  return (
    <section id="policies">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="min-w-0">
          <h2 className="ns-section-title !mb-1">اطلاعات کاربردی</h2>
          <p className="text-xs md:text-sm text-text-muted">نکات مهم قبل از بازدید از این مقصد</p>
        </div>
      </div>

      <div className="rounded-[10px] md:rounded-lg border border-border bg-white p-5 md:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {destination.opening_hours && (
            <InfoBlock icon={Clock} title="ساعت کاری" text={destination.opening_hours} />
          )}
          {destination.entrance_fee && (
            <InfoBlock icon={DollarSign} title="قیمت ورودی" text={destination.entrance_fee} />
          )}
          {destination.best_season?.length > 0 && (
            <div className="flex items-start gap-3 p-4 rounded-lg bg-bg-sec/30 border border-border/40 hover:border-primary/30 hover:bg-primary/5 transition-all duration-500 ease-out">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Sun className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-text-strong mb-1">بهترین فصل سفر</h3>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {destination.best_season.map((season) => (
                    <span key={season} className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold">
                      {season}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
          {destination.address && <InfoBlock icon={MapPin} title="آدرس" text={destination.address} />}
          {destination.duration && destination.duration !== "—" && (
            <InfoBlock icon={Camera} title="مدت بازدید" text={destination.duration} />
          )}
          <InfoBlock icon={Users} title="نوع مقصد" text={destination.type} />
          {destination.facilities && <InfoBlock icon={Building2} title="امکانات" text={destination.facilities} />}
          {destination.accessibility && <InfoBlock icon={Accessibility} title="دسترسی‌ها" text={destination.accessibility} />}
        </div>

        {structural.length > 0 && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {structural.map((s) => (
              <div key={s.label} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-bg-sec/30 border border-border/40">
                <span className="text-xs text-text-muted">{s.label}</span>
                <span className="text-xs font-bold text-text-strong">{s.value}</span>
              </div>
            ))}
          </div>
        )}

        {destination.more_desc && (
          <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-text-muted leading-6 whitespace-pre-line">{destination.more_desc}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function InfoBlock({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3 p-4 rounded-lg bg-bg-sec/30 border border-border/40 hover:border-primary/30 hover:bg-primary/5 transition-all duration-500 ease-out">
      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-bold text-text-strong mb-1">{title}</h3>
        <p className="text-xs text-text-muted whitespace-pre-line">{text}</p>
      </div>
    </div>
  );
}