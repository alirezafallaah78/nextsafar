"use client";
import { useState } from "react";
import { Loader2, CheckCircle2, X, Minus, Plus } from "lucide-react";
import { useExchangeRates } from "@/components/exchange/use-exchange-rates";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(n);
const CUR: Record<string, string> = { USD: "دلار", EUR: "یورو", TRY: "لیر", AED: "درهم", GBP: "پوند", IRR: "تومان", CAD: "دلار کانادا", AUD: "دلار استرالیا" };
const curLabel = (c: string) => CUR[c?.toUpperCase()] || c;

export interface BookingRow { variantId: string | null; type: string; duration: string | null; person: string | null; price: number; currency: string; priceToman?: number | null; }

export default function VisaBooking({ slug, title, rows }: { slug: string; title: string; rows: BookingRow[] }) {
  const [active, setActive] = useState<BookingRow | null>(null);
  const [count, setCount] = useState(1);
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(""); const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ reference: string; totalAmount: number; currency: string; totalToman?: number | null; unitToman?: number | null } | null>(null);
  const [error, setError] = useState("");
  const { toDisplay, displayLabel } = useExchangeRates();
  const rowDisp = (r: BookingRow) => (r as any).priceDisplay ?? toDisplay(r.price, r.currency);

  const open = (r: BookingRow) => { setActive(r); setCount(1); setResult(null); setError(""); };
  const close = () => setActive(null);

  const submit = async () => {
    if (!active?.variantId) return;
    if (name.trim().length < 2 || phone.trim().length < 8) { setError("نام و شماره موبایل معتبر وارد کنید"); return; }
    setSubmitting(true); setError("");
    try {
      const res = await fetch(`${API}/visa/public/${encodeURIComponent(slug)}/book`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: active.variantId, count, customerName: name.trim(), phone: phone.trim(), email: email.trim() || undefined, message: message.trim() || undefined, idempotencyKey: crypto.randomUUID() }),
      });
      const j = await res.json();
      if (!res.ok || !j?.success) throw new Error(j?.message || "خطا در ثبت درخواست");
      setResult(j.data);
    } catch (e: any) { setError(e?.message || "خطا در ثبت درخواست"); }
    finally { setSubmitting(false); }
  };

  if (!rows.length) return null;
  const btn = "inline-flex items-center justify-center gap-1.5 rounded-md bg-visa px-4 py-2 text-[13px] font-bold text-white transition hover:opacity-90 disabled:opacity-50";

  return (
    <section>
      <h2 className="mb-4 text-lg font-extrabold text-text-strong md:text-xl">قیمت انواع ویزا</h2>
      <div className="space-y-3">
        {rows.map((p, i) => (
          <div key={i} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-white p-4 shadow-sm transition hover:border-visa/40 hover:shadow-md">
            <div className="min-w-0">
              <div className="text-[14px] font-extrabold text-text-strong">{p.type || "ویزا"}</div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-text-muted">
                {p.duration && <span>مدت: {p.duration}</span>}
                {p.person && <span>{p.person}</span>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-left">
                <div className="text-[16px] font-black tabular-nums text-visa">{fa(Math.round(p.price))} {curLabel(p.currency)}</div>
                {rowDisp(p) != null && <div className="text-[12px] font-bold tabular-nums text-text-muted">≈ {fa(rowDisp(p)!)} {displayLabel}</div>}
                <div className="text-[12px] text-text-subtle">هر نفر</div>
              </div>
              {p.variantId
                ? <button type="button" onClick={() => open(p)} className={btn}>رزرو</button>
                : <a href={`/contact-us?visa=${encodeURIComponent(slug)}&visaName=${encodeURIComponent(title)}`} className={btn}>درخواست</a>}
            </div>
          </div>
        ))}
      </div>

      {active && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" onClick={close}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            {result ? (
              <div className="text-center">
                <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-success" />
                <h3 className="text-lg font-extrabold text-text-strong">درخواست ثبت شد</h3>
                <p className="mt-2 text-sm text-text-muted">کد پیگیری: <span className="font-bold text-text-strong">{result.reference.slice(0, 8)}</span></p>
                <p className="mt-1 text-sm text-text-muted">مبلغ: {fa(Math.round(result.totalAmount))} {curLabel(result.currency)}</p>
                {((result as any).totalDisplay ?? toDisplay(result.totalAmount, result.currency)) != null && (
                  <p className="mt-0.5 text-[13px] font-bold tabular-nums text-text-strong">≈ {fa(((result as any).totalDisplay ?? toDisplay(result.totalAmount, result.currency))!)} {(result as any).display_label ?? displayLabel}</p>
                )}
                <p className="mt-2 text-[12px] text-text-subtle">کارشناسان ما به‌زودی با شما تماس می‌گیرند.</p>
                <button onClick={close} className={`${btn} mt-4`}>بستن</button>
              </div>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-text-strong">درخواست رزرو ویزا</h3>
                  <button onClick={close} aria-label="بستن"><X className="h-5 w-5 text-text-muted" /></button>
                </div>
                <div className="mb-3 rounded-lg bg-bg-sec p-3 text-[13px]">
                  <div className="font-bold text-text-strong">{active.type}</div>
                  <div className="text-text-muted">{fa(Math.round(active.price))} {curLabel(active.currency)} / نفر</div>
                  {rowDisp(active) != null && <div className="mt-0.5 text-[12px] font-bold tabular-nums text-text-strong">≈ {fa(rowDisp(active)!)} {displayLabel} / نفر — مجموع: {fa(rowDisp(active)! * count)} {displayLabel}</div>}
                </div>
                <label className="mb-1 block text-[13px] font-bold text-text-strong">تعداد نفرات</label>
                <div className="mb-3 flex items-center gap-3">
                  <button onClick={() => setCount((c) => Math.max(1, c - 1))} className="flex h-9 w-9 items-center justify-center rounded-md border border-border" aria-label="کمتر"><Minus className="h-4 w-4" /></button>
                  <span className="w-8 text-center text-[16px] font-bold">{fa(count)}</span>
                  <button onClick={() => setCount((c) => Math.min(20, c + 1))} className="flex h-9 w-9 items-center justify-center rounded-md border border-border" aria-label="بیشتر"><Plus className="h-4 w-4" /></button>
                  <span className="ms-auto text-[12px] text-text-subtle">مبلغ نهایی توسط سیستم محاسبه می‌شود</span>
                </div>
                <div className="space-y-3">
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="نام و نام خانوادگی" className="ns-input !h-11" />
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="شماره موبایل" dir="ltr" inputMode="tel" className="ns-input !h-11 text-left" />
                  <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ایمیل (اختیاری)" dir="ltr" className="ns-input !h-11 text-left" />
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="توضیحات (اختیاری)" rows={2} className="ns-input" />
                </div>
                {error && <p className="mt-2 text-[12px] font-bold text-danger">{error}</p>}
                <button onClick={submit} disabled={submitting} className={`${btn} mt-4 w-full`}>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />} ثبت درخواست
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
