import type { Metadata } from "next";
import { Clock3, PlaneTakeoff, ShieldCheck, Wallet } from "lucide-react";
import FlightForm from "@/components/search/forms/FlightForm";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);
  const o = first(sp.origin);
  const d = first(sp.destination);
  return {
    title:
      o && d ? `استعلام قیمت پرواز ${o} به ${d} | سفر بعدی` : "استعلام قیمت پرواز | سفر بعدی",
    description:
      "استعلام قیمت چارتر و سیستمی پرواز توسط کارشناسان؛ پاسخ پیامکی حداکثر ۳۰ دقیقه و پرداخت آنلاین فقط پس از تأیید قیمت.",
    alternates: { canonical: "/flights" },
    robots: { index: true, follow: true },
  };
}

const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

const STEPS = [
  {
    icon: PlaneTakeoff,
    title: "۱. ثبت درخواست",
    text: "مسیر، تاریخ و تعداد مسافر را وارد کنید و شماره موبایل بدهید.",
  },
  {
    icon: Clock3,
    title: "۲. استعلام توسط کارشناس",
    text: "قیمت چارتر و سیستمی از تأمین‌کنندگان معتبر استعلام می‌شود؛ حداکثر ۳۰ دقیقه در ساعات کاری.",
  },
  {
    icon: Wallet,
    title: "۳. پیامک قیمت + پرداخت آنلاین",
    text: "قیمت نهایی پیامک می‌شود؛ در صورت تأیید شما، لینک پرداخت امن ارسال می‌گردد.",
  },
];

export default async function FlightsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const origin = first(sp.origin) ?? "";
  const originCode = first(sp.originCode) ?? "";
  const destination = first(sp.destination) ?? "";
  const destCode = first(sp.destCode) ?? "";
  const departDate = first(sp.departDate) ?? "";
  const returnDate = first(sp.returnDate) ?? "";
  const tripType = (first(sp.tripType) === "round" ? "round" : "one") as "one" | "round";
  const cabin = first(sp.cabin) ?? "economy";
  const adults = Number(first(sp.adults) ?? 1) || 1;
  const children = Number(first(sp.children) ?? 0) || 0;

  return (
    <div className="ns-container py-6 md:py-10 space-y-6">
      <section
        id="flight-form"
        className="rounded-lg border border-border bg-white shadow-card p-4 md:p-6"
      >
        <div className="mb-4">
          <h1 className="text-lg md:text-xl font-extrabold text-text-strong">
            استعلام قیمت پرواز
          </h1>
          <p className="text-xs md:text-sm text-text-muted mt-1 leading-6">
            مسیر و تاریخ را انتخاب کنید؛ کارشناسان ما قیمت چارتر و سیستمی را استعلام
            می‌کنند و نتیجه را پیامک می‌کنند. پرداخت فقط پس از تأیید قیمت انجام می‌شود.
          </p>
        </div>
        <FlightForm
          key={`${originCode}-${destCode}-${departDate}-${returnDate}-${tripType}-${cabin}`}
          tripType={tripType}
          cabin={cabin}
          initial={{
            origin: origin ? { label: origin, code: originCode } : null,
            dest: destination ? { label: destination, code: destCode } : null,
            from: departDate || undefined,
            to: returnDate || undefined,
            adults,
            kids: children,
          }}
        />
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.title} className="rounded-lg border border-border bg-white p-4 shadow-card">
            <s.icon className="w-6 h-6 text-primary mb-2" />
            <h2 className="text-sm font-extrabold text-text-strong mb-1">{s.title}</h2>
            <p className="text-xs text-text-muted leading-6">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="flex items-start gap-2.5 rounded-lg bg-info/10 border border-info/20 px-4 py-3 text-xs text-text-strong leading-6">
        <ShieldCheck className="w-4 h-4 text-info shrink-0 mt-0.5" />
        <span>
          رزرو و صدور بلیط توسط آژانس همکار انجام می‌شود؛ تا پیش از تأیید نهایی قیمت،
          هیچ مبلغی از شما دریافت نمی‌شود.
        </span>
      </section>
    </div>
  );
}
