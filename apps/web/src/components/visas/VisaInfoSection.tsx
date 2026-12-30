import { Clock, CalendarCheck } from "lucide-react";

interface Props { title: string; category: string | null; flag: string | null; issue: string | null; expiry: string | null; }

export default function VisaInfoSection({ title, category, flag, issue, expiry }: Props) {
  return (
    <section className="ns-container pt-6 md:pt-8">
      <div className="rounded-lg border border-border/60 bg-gradient-to-l from-primary/5 via-bg-sec/50 to-bg-sec/80 p-4 shadow-sm md:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* سمت راست: پرچم + تیتر */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="shrink-0">
              {flag ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={flag} alt={`پرچم ${title}`} className="h-12 w-16 rounded-md border border-border object-cover shadow-sm md:h-14 md:w-20" />
              ) : (
                <div className="flex h-12 w-16 items-center justify-center rounded-md border border-border bg-bg-sec text-2xl md:h-14 md:w-20">🏳️</div>
              )}
            </div>
            <div className="min-w-0">
              {category && <span className="mb-1 inline-flex rounded-full bg-visa/10 px-2.5 py-0.5 text-[11px] font-bold text-visa">{category}</span>}
              <h1 className="text-lg font-extrabold leading-tight text-text-strong md:text-2xl">{title}</h1>
            </div>
          </div>

          {/* سمت چپ: زمان صدور بالا / اعتبار پایین */}
          <div className="flex shrink-0 flex-col gap-2">
            {issue && (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-text-muted">
                <Clock className="h-4 w-4 text-visa" /> زمان صدور: <span className="text-text-strong">{issue}</span>
              </span>
            )}
            {expiry && (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-text-muted">
                <CalendarCheck className="h-4 w-4 text-visa" /> مدت اعتبار پس از صدور: <span className="text-text-strong">{expiry}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
