"use client";

import { useEffect, useState } from "react";
import { Send, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";

interface FormState {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  company: string; // honeypot
}

const INITIAL: FormState = { name: "", email: "", phone: "", subject: "", message: "", company: "" };

export default function ContactForm() {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [error, setError] = useState("");
  const [ctx, setCtx] = useState<{ tour: string; hotel: string; date: string } | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const tour = sp.get("tour"); const hotel = sp.get("hotel");
    if (!tour && !hotel) return;
    const tourName = sp.get("tourName") || tour || "";
    const hotelName = sp.get("hotelName") || hotel || "";
    const date = sp.get("date") || "";
    setCtx({ tour: tourName, hotel: hotelName, date });
    setForm((f) => ({
      ...f,
      subject: `درخواست رزرو تور${hotelName ? " — " + hotelName : ""}`,
      message: `سلام، درخواست رزرو تور «${tourName}»${hotelName ? ` با انتخاب «${hotelName}»` : ""}${date ? ` برای تاریخ ${date}` : ""} را دارم. لطفاً برای هماهنگی و پرداخت راهنمایی کنید.`,
    }));
  }, []);

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.company) return; // honeypot
    if (form.name.trim().length < 3) return setError("نام باید حداقل ۳ حرف باشد.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError("ایمیل معتبر وارد کنید.");
    if (form.message.trim().length < 10) return setError("پیام باید حداقل ۱۰ حرف باشد.");

    setStatus("loading");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          subject: form.subject,
          message: form.message,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.message || "ارسال ناموفق بود.");
      setStatus("ok");
      setForm(INITIAL);
    } catch (err) {
      setStatus("error");
      setError((err as Error).message || "خطا در ارسال پیام. دوباره تلاش کنید.");
    }
  };

  if (status === "ok") {
    return (
      <div className="ns-card p-8 text-center">
        <CheckCircle2 className="w-12 h-12 text-success mx-auto mb-3" />
        <h3 className="text-base font-extrabold text-text-strong mb-2">پیام شما ارسال شد</h3>
        <p className="text-sm text-text-muted mb-5">کارشناسان ما در کمتر از ۲۴ ساعت کاری پاسخ می‌دهند.</p>
        <button type="button" onClick={() => setStatus("idle")} className="ns-btn ns-btn-outline">
          ارسال پیام جدید
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="ns-card p-5 md:p-6 space-y-4" noValidate>
      <input
        type="text"
        value={form.company}
        onChange={set("company")}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      {ctx && (
        <div className="rounded-lg border border-primary/30 bg-primary-lightest/40 p-3 text-xs text-text-strong">
          <span className="font-bold">درخواست رزرو:</span> {ctx.tour}{ctx.hotel ? ` — ${ctx.hotel}` : ""}{ctx.date ? ` — ${ctx.date}` : ""}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-text-strong mb-1.5">نام و نام خانوادگی *</label>
          <input className="ns-input" value={form.name} onChange={set("name")} placeholder="مثلاً علی محمدی" />
        </div>
        <div>
          <label className="block text-xs font-bold text-text-strong mb-1.5">ایمیل *</label>
          <input className="ns-input" type="email" dir="ltr" value={form.email} onChange={set("email")} placeholder="you@example.com" />
        </div>
        <div>
          <label className="block text-xs font-bold text-text-strong mb-1.5">شماره تماس</label>
          <input className="ns-input" type="tel" dir="ltr" value={form.phone} onChange={set("phone")} placeholder="09xxxxxxxxx" />
        </div>
        <div>
          <label className="block text-xs font-bold text-text-strong mb-1.5">موضوع</label>
          <input className="ns-input" value={form.subject} onChange={set("subject")} placeholder="موضوع پیام" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-text-strong mb-1.5">پیام *</label>
        <textarea className="ns-textarea" rows={5} value={form.message} onChange={set("message")} placeholder="پیام خود را بنویسید…" />
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-danger/10 border border-danger/20 p-3 text-xs text-danger">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <button type="submit" disabled={status === "loading"} className="ns-btn ns-btn-primary w-full sm:w-auto">
        {status === "loading" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        ارسال پیام
      </button>
    </form>
  );
}