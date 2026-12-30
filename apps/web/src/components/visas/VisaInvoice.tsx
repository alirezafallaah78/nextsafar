import { Info } from "lucide-react";
const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n));

export interface InvoiceProps {
  variantType: string; foreignPerAdult: string; unitLabel: string;
  adults: number; children: number;
  perAdult: number | null; perChild: number | null; total: number | null;
}
export default function VisaInvoice({ variantType, foreignPerAdult, unitLabel, adults, children, perAdult, perChild, total }: InvoiceProps) {
  return (
    <aside className="lg:sticky lg:top-[calc(var(--ns-header-offset)+1rem)]">
      <div className="overflow-hidden rounded-lg border border-border/70 bg-white shadow-sm">
        <div className="border-b border-border bg-bg-sec px-4 py-3"><h3 className="text-sm font-extrabold text-text-strong">صورتحساب</h3></div>
        <div className="space-y-3 p-4 text-[13px]">
          <Row k="نوع ویزا" v={variantType || "ویزا"} />
          <Row k="قیمت هر بزرگسال" v={foreignPerAdult} />
          <div className="h-px bg-border" />
          {perAdult != null && <Row k={`بزرگسال × ${fa(adults)}`} v={`${fa(perAdult * adults)} ${unitLabel}`} />}
          {children > 0 && perChild != null && <Row k={`کودک × ${fa(children)}`} v={`${fa(perChild * children)} ${unitLabel}`} />}
          <div className="h-px bg-border" />
          <div className="flex items-center justify-between rounded-lg bg-visa/10 p-3">
            <span className="text-[13px] font-extrabold text-text-strong">قابل پرداخت</span>
            <span className="text-[16px] font-black tabular-nums text-visa">{total != null ? `${fa(total)} ${unitLabel}` : "استعلامی"}</span>
          </div>
          <p className="flex items-start gap-1.5 text-[11px] leading-5 text-text-subtle">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> مبلغ بر اساس نرخ روز ارز و واحد پول سایت محاسبه شده است؛ مبلغ نهایی هنگام تأیید کارشناس اعلام می‌شود.
          </p>
        </div>
      </div>
    </aside>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex items-start justify-between gap-3"><span className="text-text-muted">{k}</span><span className="text-left font-bold tabular-nums text-text-strong">{v}</span></div>;
}
