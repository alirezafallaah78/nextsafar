"use client";
import Select from "@/components/ui/Select";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, BookUser } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import type { VisaBookingRow } from "@/types/visa";
import { DatePicker } from "@/components/ui/date-picker";
import { todayISO, addDaysISO, addYearsISO } from "@/lib/date";
import VisaInvoice from "./VisaInvoice";
import VisaSteps from "./VisaSteps";
import { loadDraft, saveDraft, type VisaDraft } from "@/lib/visa-booking/draft";

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n));
const ORD = ["اول", "دوم", "سوم", "چهارم", "پنجم", "ششم", "هفتم", "هشتم", "نهم"];
const CODES = [
  { v: "+98", l: "IR +98" }, { v: "+971", l: "AE +971" }, { v: "+90", l: "TR +90" },
  { v: "+964", l: "IQ +964" }, { v: "+93", l: "AF +93" }, { v: "+92", l: "PK +92" },
  { v: "+49", l: "DE +49" }, { v: "+44", l: "GB +44" }, { v: "+1", l: "US +1" },
];

const toEn = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
/** رقم اول هرگز صفر — کد کشور جداست */
const cleanMobile = (s: string) => toEn(s).replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
const isMobile = (s: string) => /^\d{9,12}$/.test(s);
const isNational = (s: string) => /^\d{10}$/.test(toEn(s).replace(/\D/g, ""));

interface Pax {
  kind: "adult" | "child"; leader: boolean;
  firstName: string; lastName: string; nationalId: string;
  code: string; mobile: string; birth: string; passportExp: string; travel: string; address: string;
}
const emptyPax = (kind: "adult" | "child", leader: boolean): Pax => ({
  kind, leader, firstName: "", lastName: "", nationalId: "", code: "+98", mobile: "", birth: "", passportExp: "", travel: "", address: "",
});

interface Props {
  slug: string; visaTitle: string; row: VisaBookingRow;
  adults: number; children: number;
  unitLabel: string; perAdult: number | null; perChild: number | null; total: number | null;
  foreignPerAdult: string; issueFrom: number; issueTo: number; variantIndex: number;
}

export default function VisaBookForm({ slug, row, adults, children, unitLabel, perAdult, perChild, total, foreignPerAdult, issueFrom, issueTo, variantIndex }: Props) {
  const { user } = useAuth();
  const router = useRouter();
  const today = todayISO();
  const leadDays = issueTo > 0 ? issueTo : 1;
  const minTravel = addDaysISO(today, leadDays);
  const maxBirthAdult = addYearsISO(today, -18);
  const minBirth = addYearsISO(today, -120);

  const [email, setEmail] = useState(user?.email || "");
  const [cCode, setCCode] = useState("+98");
  const [mobile, setMobile] = useState(cleanMobile(user?.phone || ""));
  const [landline, setLandline] = useState("");
  const [pax, setPax] = useState<Pax[]>(() => [
    ...Array.from({ length: adults }, (_, i) => emptyPax("adult", i === 0)),
    ...Array.from({ length: children }, () => emptyPax("child", false)),
  ]);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [fail, setFail] = useState<string | null>(null);

  useEffect(() => {
    const d = loadDraft(slug);
    if (!d || d.variantIndex !== undefined && d.pax?.length !== adults + children) return;
    setEmail(d.contact.email); setCCode(d.contact.code); setMobile(d.contact.mobile); setLandline(d.contact.landline);
    setPax(d.pax as Pax[]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const setP = (i: number, k: keyof Pax, v: string) => setPax((a) => a.map((p, j) => (j === i ? { ...p, [k]: v } : p)));

  const fillLeader = () => {
    if (!user) return;
    const parts = (user.display_name || "").trim().split(/\s+/);
    setPax((a) => a.map((p, j) => (j === 0 ? { ...p, firstName: parts[0] || "", lastName: parts.slice(1).join(" "), mobile: cleanMobile(user.phone || p.mobile) } : p)));
    if (user.email) setEmail(user.email);
    if (user.phone) setMobile(cleanMobile(user.phone));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!isEmail(email)) e.email = "ایمیل معتبر وارد کنید";
    if (!isMobile(mobile)) e.mobile = "شماره موبایل معتبر وارد کنید";
    pax.forEach((p, i) => {
      if (!p.firstName.trim()) e[`p${i}.firstName`] = "الزامی";
      if (!p.lastName.trim()) e[`p${i}.lastName`] = "الزامی";
      if (p.kind === "adult" && !isNational(p.nationalId)) e[`p${i}.nationalId`] = "کد ملی ۱۰ رقمی";
      if (!isMobile(p.mobile)) e[`p${i}.mobile`] = "موبایل نامعتبر";
      if (!p.birth) e[`p${i}.birth`] = "تاریخ تولد را انتخاب کنید";
      else if (p.birth > today) e[`p${i}.birth`] = "تاریخ تولد نامعتبر";
      else if (p.kind === "adult" && p.birth > maxBirthAdult) e[`p${i}.birth`] = "بزرگسال باید حداقل ۱۸ سال داشته باشد";
      if (!p.travel) e[`p${i}.travel`] = "تاریخ رفت را انتخاب کنید";
      else if (p.travel < minTravel) e[`p${i}.travel`] = `حداقل ${fa(leadDays)} روز بعد (زمان صدور ویزا)`;
      if (!p.passportExp) e[`p${i}.passportExp`] = "تاریخ انقضا پاسپورت را انتخاب کنید";
      else if (p.travel && p.passportExp <= p.travel) e[`p${i}.passportExp`] = "باید بعد از تاریخ رفت باشد";
      else if (!p.travel && p.passportExp <= today) e[`p${i}.passportExp`] = "پاسپورت منقضی شده است";
      if (p.leader && !p.address.trim()) e[`p${i}.address`] = "الزامی";
    });
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    setFail(null);
    if (!validate()) { setFail("لطفاً خطاهای فرم را برطرف کنید."); return; }
    const draft: VisaDraft = {
      v: 1, slug, variantIndex: variantIndex, variantId: row.variantId, variantType: row.type,
      adults, children,
      contact: { email: email.trim(), code: cCode, mobile, landline },
      pax, docs: loadDraft(slug)?.docs ?? {}, updatedAt: Date.now(),
    };
    saveDraft(draft);
    router.push(`/visas/${slug}/book/documents`);
  };

  const input = (err?: string) => `ns-input !h-11 w-full text-[13px] ${err ? "!border-danger" : ""}`;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        <VisaSteps slug={slug} current={1} />
        <div>
          <h2 className="text-lg font-extrabold text-text-strong md:text-xl">اطلاعات مسافرها</h2>
          <p className="mt-1 text-[12px] text-text-muted">کاربر گرامی، لطفا در هنگام وارد کردن اطلاعات به نکات زیر توجه داشته باشید.</p>
        </div>

        <div className="flex items-start gap-3 rounded-lg border border-amber-300/60 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <ul className="list-disc space-y-1.5 ps-4 text-[12px] leading-6 text-amber-900">
            <li>لطفا از صحت اطلاعات وارد شده (شماره موبایل و ایمیل) خود اطمینان حاصل فرمائید تا در مواقع ضروری با شما تماس گرفته شود.</li>
            <li>در حال حاضر امکان ارائه خدمت برای ویزا به اتباع در داخل ایران وجود ندارد، لذا در درخواست های خود توجه داشته باشید.</li>
          </ul>
        </div>

        {issueTo > 0 && (
          <p className="rounded-lg border border-visa/30 bg-visa/5 p-3 text-[12px] font-bold leading-6 text-text-strong">
            زمان اخذ این ویزا: {issueFrom > 0 ? `از ${fa(issueFrom)} تا ${fa(issueTo)}` : `تا ${fa(issueTo)}`} روز کاری — تاریخ رفت باید حداقل {fa(issueTo)} روز بعد از امروز باشد.
          </p>
        )}

        <section className="rounded-lg border border-border bg-white p-4 shadow-sm md:p-5">
          <h3 className="mb-4 text-[14px] font-extrabold text-text-strong">اطلاعات تماس</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ایمیل" err={errs.email}>
              <input value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" type="email" placeholder="you@example.com" className={input(errs.email)} />
            </Field>
            <Field label="شماره موبایل" err={errs.mobile}>
              <div className="flex gap-2" dir="ltr">
                <Select value={cCode} onChange={(e) => setCCode(e.target.value)} className="ns-input !h-11 w-28 shrink-0 text-[12px]">
                  {CODES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
                </Select>
                <input value={mobile} onChange={(e) => setMobile(cleanMobile(e.target.value))} dir="ltr" inputMode="numeric" maxLength={12} placeholder="9121234567" className={input(errs.mobile)} />
              </div>
            </Field>
            <Field label="تلفن ثابت (اختیاری)">
              <input value={landline} onChange={(e) => setLandline(toEn(e.target.value).replace(/\D/g, "").slice(0, 12))} dir="ltr" inputMode="numeric" placeholder="02112345678" className={input()} />
            </Field>
          </div>
        </section>

        {pax.map((p, i) => (
          <section key={i} className="rounded-lg border border-border bg-white p-4 shadow-sm md:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-[14px] font-extrabold text-text-strong">{p.kind === "adult" ? "بزرگسال" : "کودک"} {ORD[i] ?? i + 1}</h3>
                {p.leader && <span className="rounded-full bg-visa/10 px-2.5 py-0.5 text-[11px] font-bold text-visa">سرپرست</span>}
              </div>
              {p.leader && (
                <button type="button" onClick={fillLeader} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-bold text-text-strong hover:bg-bg-sec">
                  <BookUser className="h-3.5 w-3.5 text-visa" /> دفترچه مسافران
                </button>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="نام (فارسی)" err={errs[`p${i}.firstName`]}>
                <input value={p.firstName} onChange={(e) => setP(i, "firstName", e.target.value)} className={input(errs[`p${i}.firstName`])} />
              </Field>
              <Field label="نام خانوادگی (فارسی)" err={errs[`p${i}.lastName`]}>
                <input value={p.lastName} onChange={(e) => setP(i, "lastName", e.target.value)} className={input(errs[`p${i}.lastName`])} />
              </Field>
              <Field label="کد ملی" err={errs[`p${i}.nationalId`]}>
                <input value={p.nationalId} onChange={(e) => setP(i, "nationalId", toEn(e.target.value).replace(/\D/g, "").slice(0, 10))} dir="ltr" inputMode="numeric" maxLength={10} className={input(errs[`p${i}.nationalId`])} />
              </Field>
              <Field label="شماره موبایل" err={errs[`p${i}.mobile`]}>
                <div className="flex gap-2" dir="ltr">
                  <Select value={p.code} onChange={(e) => setP(i, "code", e.target.value)} className="ns-input !h-11 w-28 shrink-0 text-[12px]">
                    {CODES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
                  </Select>
                  <input value={p.mobile} onChange={(e) => setP(i, "mobile", cleanMobile(e.target.value))} dir="ltr" inputMode="numeric" maxLength={12} placeholder="9121234567" className={input(errs[`p${i}.mobile`])} />
                </div>
              </Field>
              <Field label="تاریخ تولد" err={errs[`p${i}.birth`]}>
                <DatePicker value={p.birth || null} onChange={(v) => setP(i, "birth", v ?? "")}
                  min={minBirth} max={p.kind === "adult" ? maxBirthAdult : today}
                  error={!!errs[`p${i}.birth`]} hint={p.kind === "adult" ? "بزرگسال باید حداقل ۱۸ سال داشته باشد." : undefined} />
              </Field>
              <Field label="تاریخ انقضا پاسپورت" err={errs[`p${i}.passportExp`]}>
                <DatePicker value={p.passportExp || null} onChange={(v) => setP(i, "passportExp", v ?? "")}
                  min={p.travel ? addDaysISO(p.travel, 1) : addDaysISO(today, 1)} max={addYearsISO(today, 20)}
                  error={!!errs[`p${i}.passportExp`]} hint="باید بعد از تاریخ رفت باشد." />
              </Field>
              <Field label="تاریخ رفت" err={errs[`p${i}.travel`]}>
                <DatePicker value={p.travel || null} onChange={(v) => setP(i, "travel", v ?? "")}
                  min={minTravel} max={addYearsISO(today, 3)} error={!!errs[`p${i}.travel`]}
                  hint={issueTo > 0 ? `زمان صدور این ویزا تا ${fa(issueTo)} روز است؛ تاریخ رفت باید بعد از آن باشد.` : undefined} />
              </Field>
              <Field label={p.leader ? "آدرس" : "آدرس (اختیاری)"} err={errs[`p${i}.address`]}>
                <input value={p.address} onChange={(e) => setP(i, "address", e.target.value)} className={input(errs[`p${i}.address`])} />
              </Field>
            </div>
          </section>
        ))}

        {fail && <p className="rounded-lg border border-danger/40 bg-danger/5 p-3 text-[12px] font-bold text-danger">{fail}</p>}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link href={`/visas/${slug}`} className="rounded-lg border border-border px-6 py-3 text-[13px] font-bold text-text-strong hover:bg-bg-sec">انصراف</Link>
          <button type="button" onClick={submit}
            className="inline-flex items-center gap-2 rounded-lg bg-visa px-6 py-3 text-[14px] font-extrabold text-white transition hover:opacity-90">
            ذخیره و ادامه
          </button>
        </div>
      </div>

      <VisaInvoice variantType={row.type} foreignPerAdult={foreignPerAdult} unitLabel={unitLabel}
        adults={adults} children={children} perAdult={perAdult} perChild={perChild} total={total} />
    </div>
  );
}

function Field({ label, err, children }: { label: string; err?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-[12px] font-bold text-text-muted">{label}</label>
      {children}
      {err && <p className="mt-1 text-[11px] font-bold text-danger">{err}</p>}
    </div>
  );
}
