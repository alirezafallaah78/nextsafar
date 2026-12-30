"use client";
import Select from "@/components/ui/Select";
import { useEffect, useState } from "react";
import { CheckCircle2, Lightbulb, Loader2, Send } from "lucide-react";
import {
  CityPicker,
  CityValue,
  DateRangePicker,
  DateRangeValue,
  Field,
  PassengerPicker,
  SwapButton,
  parseJalaliDate,
  todayJalali,
} from "../fields";

interface Props {
  tripType?: "one" | "round";
  cabin?: string;
  initial?: {
    origin?: CityValue | null;
    dest?: CityValue | null;
    from?: string;
    to?: string;
    adults?: number;
    kids?: number;
  };
}

/* تبدیل شمسی به ISO میلادی با اجزای محلی (بدون شیفت UTC) */
const toISO = (jalali?: string): string | undefined => {
  const d = parseJalaliDate(jalali);
  if (!d) return undefined;
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

/* نرمال‌سازی موبایل: ارقام فارسی/عربی، پیشوندهای +98/0098/98 */
const normalizePhone = (raw: string): string | null => {
  let s = raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s\-()]/g, "");
  if (s.startsWith("+98")) s = "0" + s.slice(3);
  else if (s.startsWith("0098")) s = "0" + s.slice(4);
  else if (s.startsWith("98") && s.length === 12) s = "0" + s.slice(2);
  return /^09\d{9}$/.test(s) ? s : null;
};

export default function FlightForm({
  tripType: initTripType = "one",
  cabin: initCabin = "economy",
  initial,
}: Props) {
  const [tripType, setTripType] = useState<"one" | "round">(initTripType);
  const [cabin, setCabin] = useState(initCabin);
  const [origin, setOrigin] = useState<CityValue | null>(initial?.origin ?? null);
  const [dest, setDest] = useState<CityValue | null>(initial?.dest ?? null);
  const [dates, setDates] = useState<DateRangeValue>(
    initial?.from ? { from: initial.from, to: initial.to } : {},
  );
  const [adults, setAdults] = useState(initial?.adults ?? 1);
  const [kids, setKids] = useState(initial?.kids ?? 0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  /* آپدیت فرم وقتی initial تغییر کند */
  useEffect(() => {
    if (initial) {
      setOrigin(initial.origin ?? null);
      setDest(initial.dest ?? null);
      setDates(initial.from ? { from: initial.from, to: initial.to } : {});
      setAdults(initial.adults ?? 1);
      setKids(initial.kids ?? 0);
    }
  }, [initial]);

  /* اگر نوع سفر یک‌طرفه شد، تاریخ برگشت پاک شود */
  useEffect(() => {
    if (tripType === "one") setDates((d) => ({ from: d.from, to: undefined }));
  }, [tripType]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!origin) { setError("مبدا را انتخاب کنید"); return; }
    if (!dest) { setError("مقصد را انتخاب کنید"); return; }
    if (origin.code && dest.code && origin.code === dest.code) { setError("مبدا و مقصد یکسان است"); return; }
    if (!dates.from) { setError("تاریخ رفت الزامی است"); return; }
    const today = parseJalaliDate(todayJalali());
    const fromDate = parseJalaliDate(dates.from);
    if (!fromDate) { setError("تاریخ رفت نامعتبر است"); return; }
    if (today && fromDate < today) { setError("تاریخ رفت نمی‌تواند در گذشته باشد"); return; }
    if (tripType === "round") {
      if (!dates.to) { setError("تاریخ برگشت الزامی است"); return; }
      const toDate = parseJalaliDate(dates.to);
      if (!toDate) { setError("تاریخ برگشت نامعتبر است"); return; }
      if (toDate < fromDate) { setError("برگشت نمی‌تواند قبل از رفت باشد"); return; }
    }
    if (adults < 1) { setError("حداقل یک بزرگسال الزامی است"); return; }
    const normalPhone = normalizePhone(phone);
    if (!normalPhone) { setError("شماره موبایل معتبر وارد کنید (مثل 09123456789)"); return; }
    if (name.trim() && name.trim().length < 2) { setError("نام باید حداقل ۲ حرف باشد"); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadType: "FLIGHT_QUERY",
          phone: normalPhone,
          customerName: name.trim() || undefined,
          passengerCount: adults + kids,
          preferredDate: toISO(dates.from),
          source: "WEB_FLIGHT_FORM",
          website,
          payload: {
            origin: origin.label,
            originCode: origin.code || "",
            destination: dest.label,
            destCode: dest.code || "",
            departDate: toISO(dates.from),
            returnDate: tripType === "round" ? toISO(dates.to) : undefined,
            tripType,
            cabin,
            adults,
            children: kids,
          },
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        setDone(true);
      } else {
        setError(typeof data?.message === "string" ? data.message : "خطا در ثبت درخواست؛ دوباره تلاش کنید.");
      }
    } catch {
      setError("خطا در ارتباط با سرور؛ دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-lg border border-success/30 bg-success/5 p-5 md:p-6 text-center" role="status" aria-live="polite">
        <CheckCircle2 className="w-10 h-10 text-success mx-auto mb-3" />
        <h3 className="font-extrabold text-text-strong mb-1">درخواست استعلام ثبت شد</h3>
        <p className="text-sm text-text-muted leading-7 max-w-lg mx-auto">
          کارشناسان ما قیمت مسیر <b className="text-text-strong">{origin?.label} ← {dest?.label}</b> را
          استعلام می‌کنند و نتیجه را حداکثر تا <b className="text-text-strong">۳۰ دقیقه</b> (ساعات کاری ۹ تا ۲۱)
          به شمارهٔ <b dir="ltr" className="text-text-strong">{phone}</b> پیامک می‌کنند.
          پرداخت فقط پس از تأیید قیمت انجام می‌شود.
        </p>
        <button
          type="button"
          onClick={() => { setDone(false); setError(""); }}
          className="ns-btn ns-btn-outline h-10 px-5 mt-4"
        >
          ثبت درخواست جدید
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {/* نوع سفر + کابین + راهنما */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="inline-flex rounded-md border border-border bg-bg-sec p-1 gap-1">
          <button
            type="button"
            onClick={() => setTripType("one")}
            className={`px-4 py-1.5 rounded-sm text-xs font-bold transition cursor-pointer ${
              tripType === "one"
                ? "bg-white text-primary-dark shadow-sm"
                : "text-text-muted hover:text-text-strong"
            }`}
          >
            یک‌طرفه
          </button>
          <button
            type="button"
            onClick={() => setTripType("round")}
            className={`px-4 py-1.5 rounded-sm text-xs font-bold transition cursor-pointer ${
              tripType === "round"
                ? "bg-white text-primary-dark shadow-sm"
                : "text-text-muted hover:text-text-strong"
            }`}
          >
            رفت و برگشت
          </button>
        </div>

        <Select
          value={cabin}
          onChange={(e) => setCabin(e.target.value)}
          className="h-9 px-3 rounded-md border border-border bg-white text-xs font-bold text-text-strong outline-none focus:border-primary cursor-pointer"
          aria-label="کلاس پرواز"
        >
          <option value="economy">اکونومی</option>
          <option value="business">تجاری</option>
          <option value="first">فرست کلاس</option>
        </Select>

        <span className="ms-auto flex items-center gap-1.5 text-[11px] font-bold text-text-muted">
          <Lightbulb className="w-3.5 h-3.5 text-warning" />
          استعلام توسط کارشناسان • پاسخ پیامکی حداکثر ۳۰ دقیقه
        </span>
      </div>

      {/* فیلدهای مسیر */}
      <div className="flex flex-wrap gap-3 items-end">
        <Field label="مبدا" className="flex-1 min-w-[170px]">
          <CityPicker
            source="airports"
            value={origin}
            onChange={setOrigin}
            placeholder="مبدا (شهر / فرودگاه)"
          />
        </Field>

        <SwapButton
          onSwap={() => {
            setOrigin(dest);
            setDest(origin);
          }}
        />

        <Field label="مقصد" className="flex-1 min-w-[170px]">
          <CityPicker
            source="airports"
            value={dest}
            onChange={setDest}
            placeholder="مقصد (شهر / فرودگاه)"
          />
        </Field>

        <div className="flex-1 min-w-[280px]">
          <DateRangePicker
            value={dates}
            onChange={setDates}
            allowRange={tripType === "round"}
            fromName="تاریخ رفت"
            toName="تاریخ برگشت"
          />
        </div>

        <Field label="مسافران" className="w-full md:w-[190px]">
          <PassengerPicker
            adults={adults}
            children={kids}
            onChange={(a, c) => {
              setAdults(a);
              setKids(c);
            }}
          />
        </Field>
      </div>

      {/* تماس + ثبت درخواست */}
      <div className="flex flex-wrap gap-3 items-end">
        <Field label="شماره موبایل (برای پیامک قیمت)" className="flex-1 min-w-[200px]">
          <input
            className="ns-input w-full"
            inputMode="tel"
            autoComplete="tel"
            placeholder="09123456789"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            dir="ltr"
          />
        </Field>
        <Field label="نام (اختیاری)" className="flex-1 min-w-[170px]">
          <input
            className="ns-input w-full"
            placeholder="نام و نام خانوادگی"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </Field>
        <button
          type="submit"
          disabled={loading}
          className="ns-btn ns-btn-primary h-12 w-full md:w-auto md:min-w-[190px] self-end disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {loading ? "در حال ثبت…" : "استعلام قیمت پرواز"}
        </button>
      </div>

      {/* honeypot — از دید کاربر پنهان */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      {error && (
        <p
          className="text-sm text-danger bg-danger/5 border border-danger/20 rounded-lg px-4 py-2"
          role="alert"
          aria-live="assertive"
        >
          {error}
        </p>
      )}
    </form>
  );
}
