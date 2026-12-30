"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import {
  CityValue,
  DateRangePicker,
  DateRangeValue,
  Field,
  PassengerPicker,
  parseJalaliDate,
  todayJalali,
} from "../fields";
import TourDestinationPicker from "../fields/TourDestinationPicker";

interface Props {
  initial?: {
    dest?: CityValue | null;
    from?: string; // YYYY/MM/DD شمسی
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

export default function TourForm({ initial }: Props) {
  const router = useRouter();
  const [dest, setDest] = useState<CityValue | null>(initial?.dest ?? null);
  const [dates, setDates] = useState<DateRangeValue>(
    initial?.from ? { from: initial.from, to: initial.to } : {},
  );
  const [adults, setAdults] = useState(initial?.adults ?? 1);
  const [kids, setKids] = useState(initial?.kids ?? 0);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const today = parseJalaliDate(todayJalali());
    if (dates.from) {
      const f = parseJalaliDate(dates.from);
      if (!f) { setError("تاریخ شروع بازه نامعتبر است"); return; }
      if (today && f < today) { setError("تاریخ حرکت نمی‌تواند در گذشته باشد"); return; }
    }
    if (dates.to) {
      if (!dates.from) { setError("ابتدا تاریخ شروع بازه را انتخاب کنید"); return; }
      const f = parseJalaliDate(dates.from)!;
      const t = parseJalaliDate(dates.to);
      if (!t) { setError("تاریخ پایان بازه نامعتبر است"); return; }
      if (t < f) { setError("پایان بازه نمی‌تواند قبل از شروع آن باشد"); return; }
    }
    if (adults < 1) { setError("حداقل یک بزرگسال الزامی است"); return; }

    const p = new URLSearchParams();
    if (dest?.code) p.set("destination", dest.code);
    const fromISO = toISO(dates.from);
    const toISOEnd = toISO(dates.to);
    if (fromISO) p.set("startDateFrom", fromISO);
    if (toISOEnd) p.set("startDateTo", toISOEnd);
    p.set("passengers", String(adults + kids));
    p.set("adults", String(adults));
    p.set("children", String(kids));
    router.push(`/tours?${p.toString()}`);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="مقصد" className="flex-1 min-w-[220px]">
          <TourDestinationPicker
            value={dest}
            onChange={setDest}
            placeholder="مقصد تور (کشور / شهر) — خالی = همه"
          />
        </Field>

        <div className="flex-1 min-w-[280px]">
          <DateRangePicker
            value={dates}
            onChange={setDates}
            allowRange={true}
            fromName="از تاریخ حرکت"
            toName="تا تاریخ حرکت"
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

        <button
          type="submit"
          className="ns-btn ns-btn-primary h-12 w-full md:w-auto md:min-w-[140px]"
        >
          <Search className="w-4 h-4" />
          جستجوی تور
        </button>
      </div>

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
