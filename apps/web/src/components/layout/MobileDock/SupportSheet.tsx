"use client";
import Link from "next/link";
import { Sparkles, Phone, MessageCircle, FileText, Headphones, ChevronLeft } from "lucide-react";
import DockSheet from "./DockSheet";
import { useMobileDock } from "./use-mobile-dock";
import { openAssistant } from "./assistant-bridge";
import { SUPPORT, hasWhatsapp, whatsappHref } from "@/lib/constants/support";
import { useSupportPhone } from "@/hooks/use-support-phone";

export default function SupportSheet() {
  const { supportOpen, closeSheets } = useMobileDock();
  const support = useSupportPhone();

  const rowCls =
    "flex items-center gap-3 rounded-xl border border-border bg-white p-3.5 transition hover:border-primary hover:shadow-card";

  return (
    <DockSheet
      open={supportOpen}
      onClose={closeSheets}
      title="پشتیبانی سفر بعدی"
      subtitle={SUPPORT.hours}
      icon={<Headphones className="w-5 h-5" />}
    >
      <div className="space-y-2.5">
        <button type="button" onClick={() => { closeSheets(); openAssistant(); }} className={`${rowCls} w-full text-right`}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-lightest text-primary">
            <Sparkles className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-bold text-text-strong">دستیار هوشمند سفر</span>
            <span className="block text-[11px] text-text-muted">برنامه‌ریزی سفر با هوش مصنوعی</span>
          </span>
          <ChevronLeft className="w-4 h-4 text-text-subtle shrink-0" />
        </button>

        <a href={support.telHref} className={rowCls}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
            <Phone className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-bold text-text-strong">تماس با پشتیبانی</span>
            <span className="block text-[11px] text-text-muted" dir="ltr">{support.display}</span>
          </span>
          <ChevronLeft className="w-4 h-4 text-text-subtle shrink-0" />
        </a>

        {hasWhatsapp() && (
          <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className={rowCls}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
              <MessageCircle className="w-5 h-5" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-bold text-text-strong">گفتگو در واتس‌اپ</span>
              <span className="block text-[11px] text-text-muted">پاسخ‌گویی سریع کارشناسان</span>
            </span>
            <ChevronLeft className="w-4 h-4 text-text-subtle shrink-0" />
          </a>
        )}

        <Link href="/contact-us" onClick={closeSheets} className={rowCls}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-info/10 text-info">
            <FileText className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-bold text-text-strong">فرم تماس و درخواست</span>
            <span className="block text-[11px] text-text-muted">ثبت درخواست مشاوره یا استعلام</span>
          </span>
          <ChevronLeft className="w-4 h-4 text-text-subtle shrink-0" />
        </Link>
      </div>
    </DockSheet>
  );
}