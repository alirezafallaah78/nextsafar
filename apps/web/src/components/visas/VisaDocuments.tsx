import {
  BookUser, Image as ImageIcon, ScrollText, CreditCard, Plane, Hotel, ShieldCheck,
  ClipboardList, Wallet, Route, MapPin, Briefcase, Building2, Fingerprint, Undo2,
  History, GraduationCap, MailOpen, Shield, Syringe, Heart, FileSignature, FileText,
  type LucideIcon,
} from "lucide-react";
import type { VisaDocument } from "@/types/visa";

const DOC_ICONS: Record<string, LucideIcon> = {
  "پاسپورت": BookUser, "عکس ۳ در ۴": ImageIcon, "شناسنامه": ScrollText, "کارت ملی": CreditCard,
  "بلیط پرواز": Plane, "ووچر هتل": Hotel, "بیمه مسافرتی": ShieldCheck, "فرم اطلاعات": ClipboardList,
  "تمکن مالی": Wallet, "برنامه سفر": Route, "آدرس میزبان": MapPin, "نامه اشتغال به کار": Briefcase,
  "اصل و ترجمه سند ملکی": Building2, "انگشت نگاری": Fingerprint, "ضمانت بازگشت": Undo2,
  "پاسپورت قدیمی": History, "گواهی اشتغال به تحصیل": GraduationCap, "دعوت نامه": MailOpen,
  "کارت پایان خدمت": Shield, "واکسن": Syringe, "مدارک همسر (خانم)": Heart, "رضایت‌نامه محضری": FileSignature,
};

export default function VisaDocuments({ documents }: { documents: VisaDocument[] }) {
  if (!documents.length) return null;
  return (
    <section>
      <h2 className="mb-4 text-lg font-extrabold text-text-strong md:text-xl">مدارک مورد نیاز</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {documents.map((d, i) => {
          const Icon = DOC_ICONS[d.name] || FileText;
          return (
            <div key={i} className="flex items-start gap-3 rounded-lg border border-border/60 bg-white p-3.5 shadow-sm transition hover:border-visa/40">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-border">
                <Icon className="text-visa" style={{ width: 18, height: 18 }} />
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-text-strong">{d.name}</div>
                {d.note && <div className="mt-1 text-[13px] leading-6 text-text-muted">{d.note}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
