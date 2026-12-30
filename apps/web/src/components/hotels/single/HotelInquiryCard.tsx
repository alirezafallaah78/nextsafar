"use client";

import { useState } from "react";
import { CalendarCheck, CheckCircle2, Loader2, Send } from "lucide-react";
import Select from "@/components/ui/Select";
import type { Hotel } from "@/types/hotel";
import {
  DateRangePicker,
  DateRangeValue,
  PassengerPicker,
  parseJalaliDate,
  formatJalaliDate,
  todayJalali,
} from "@/components/search/fields";

/* تبدیل شمسی به ISO میلادی با اجزای محلی (بدون شیفت UTC) */
const toISO = (jalali?: string): string | undefined => {
  const d = parseJalaliDate(jalali);
  if (!d) return undefined;
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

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

/* پیش‌پرکردن از URL — هم ISO و هم شمسی پذیرفته می‌شود */
const urlParam = (key: string): string | null => {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(key);
};
const initialDates = (): DateRangeValue => {
  const conv = (v: string | null): string | undefined => {
    if (!v) return undefined;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? undefined : formatJalaliDate(d);
    }
    if (/^\d{4}\/\d{2}\/\d{2}$/.test(v)) return v;
    return undefined;
  };
  const from = conv(urlParam("checkIn"));
  const to = conv(urlParam("checkOut"));
  return from ? { from, to } : {};
};
const initialInt = (key: string, fallback: number): number => {
  const n = Number(urlParam(key));
  return Number.isInteger(n) && n >= 0 && n <= 20 ? n : fallback;
};

export default function HotelInquiryCard({ hotel }: { hotel: Hotel }) {
  const [dates, setDates] = useState<DateRangeValue>(initialDates);
  const [adults, setAdults] = useState(() => initialInt("adults", 2) || 2);
  const [kids, setKids] = useState(() => initialInt("children", 0));
  const [rooms, setRooms] = useState(() => initialInt("rooms", 1) || 1);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!dates.from || !dates.to) { setError("تاریخ ورود و خروج الزامی است"); return; }
    const today = parseJalaliDate(todayJalali());
    const fromDate = parseJalaliDate(dates.from);
    const toDate = parseJalaliDate(dates.to);
    if (!fromDate || !toDate) { setError("تاریخ‌ها نامعتبر هستند"); return; }
    if (today && fromDate < today) { setError("تاریخ ورود نمی‌تواند در گذشته باشد"); return; }
    if (toDate <= fromDate) { setError("تاریخ خروج باید بعد از ورود باشد"); return; }
    const normalPhone = normalizePhone(phone);
    if (!normalPhone) { setError("شماره موبایل معتبر وارد کنید (مثل 09123456789)"); return; }
    if (name.trim() && name.trim().length < 2) { setError("نام باید حداقل ۲ حرف باشد"); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadType: "HOTEL_QUERY",
          phone: normalPhone,
          customerName: name.trim() || undefined,
          relatedHotelSlug: hotel.slug,
          passengerCount: adults + kids,
          preferredDate: toISO(dates.from),
          source: "WEB_HOTEL_PAGE",
          website,
          payload: {
            hotelSlug: hotel.slug,
            hotelName: hotel.title,
            city: hotel.city_name || hotel.city,
            checkIn: toISO(dates.from),
            checkOut: toISO(dates.to),
            adults,
            children: kids,
            rooms,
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
      <div className="bg-white border border-success/30 rounded-[10px] md:rounded-lg p-4 md:p-5 shadow-sm text-center" role="status" aria-live="polite">
        <CheckCircle2 className="w-9 h-9 text-success mx-auto mb-2" />
        <h3 className="text-sm md:text-base font-extrabold text-text-strong mb-1">درخواست استعلام ثبت شد</h3>
        <p className="text-[11px] md:text-xs text-text-muted leading-6">
          قیمت و موجودی این هتل برای تاریخ‌های انتخابی استعلام می‌شود و نتیجه حداکثر تا
          <b className="text-text-strong"> ۳۰ دقیقه</b> (ساعات کاری ۹ تا ۲۱) به شمارهٔ
          <b dir="ltr" className="text-text-strong"> {phone}</b> پیامک می‌شود.
          پرداخت فقط پس از تأیید قیمت انجام می‌شود.
        </p>
        <button
          type="button"
          onClick={() => { setDone(false); setError(""); }}
          className="ns-btn ns-btn-outline h-9 px-4 mt-3 text-xs"
        >
          ثبت درخواست جدید
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-border rounded-[10px] md:rounded-lg p-4 md:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <CalendarCheck className="w-4 h-4 text-primary" />
        <h3 className="text-sm md:text-base font-extrabold text-text-strong">استعلام قیمت و رزرو</h3>
      </div>
      <p className="text-[10px] md:text-[11px] text-text-muted leading-5 mb-3">
        قیمت دقیق و موجودی اتاق‌ها پس از استعلام توسط کارشناسان، پیامک می‌شود؛ پرداخت فقط پس از تأیید شما.
      </p>

      <form onSubmit={submit} className="flex flex-col gap-2.5">
        <DateRangePicker
          value={dates}
          onChange={setDates}
          allowRange
          fromName="تاریخ ورود"
          toName="تاریخ خروج"
        />

        <div className="flex gap-2">
          <div className="flex-1">
            <PassengerPicker
              adults={adults}
              children={kids}
              onChange={(a, c) => { setAdults(a); setKids(c); }}
            />
          </div>
          <Select
            value={rooms}
            onChange={(e) => setRooms(Number(e.target.value))}
            className="ns-input !h-12 w-[86px]"
            aria-label="تعداد اتاق"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n} اتاق</option>
            ))}
          </Select>
        </div>

        <input
          className="ns-input w-full"
          inputMode="tel"
          autoComplete="tel"
          placeholder="شماره موبایل (برای پیامک قیمت)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          dir="ltr"
        />
        <input
          className="ns-input w-full"
          placeholder="نام (اختیاری)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />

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

        <button
          type="submit"
          disabled={loading}
          className="ns-btn ns-btn-primary h-11 w-full disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {loading ? "در حال ثبت…" : "استعلام قیمت و رزرو"}
        </button>

        {error && (
          <p className="text-xs text-danger bg-danger/5 border border-danger/20 rounded-lg px-3 py-2" role="alert" aria-live="assertive">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
