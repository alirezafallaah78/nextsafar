"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, Loader2, FlaskConical } from "lucide-react";

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n));

export default function MockPaymentPage() {
  const [authority, setAuthority] = useState("");
  const [amount, setAmount] = useState(0);
  const [state, setState] = useState<"idle" | "loading" | "ok" | "fail">("idle");
  const [ref, setRef] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setAuthority(q.get("authority") || "");
    setAmount(Number(q.get("amount") || 0));
  }, []);

  const pay = async (ok: boolean) => {
    setState("loading");
    const r = await fetch("/api/payment/zarinpal/verify", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ authority, status: ok ? "OK" : "NOK" }),
    }).then((x) => x.json()).catch(() => null);
    if (r?.success) { setState("ok"); setRef(r?.data?.refId || ""); }
    else setState("fail");
  };

  return (
    <div className="ns-container flex min-h-[70vh] items-center justify-center py-16">
      <div className="mx-auto max-w-md rounded-lg border border-border bg-white p-8 text-center shadow-sm">
        {state === "idle" && (<>
          <FlaskConical className="mx-auto mb-4 h-12 w-12 text-visa" />
          <h1 className="mb-2 text-xl font-extrabold text-text-strong">درگاه آزمایشی</h1>
          <p className="mb-1 text-[13px] text-text-muted">مبلغ: <b className="text-text-strong">{fa(amount)}</b></p>
          <p className="mb-6 text-[11px] text-text-subtle" dir="ltr">{authority}</p>
          <div className="flex justify-center gap-3">
            <button onClick={() => pay(true)} className="rounded-lg bg-visa px-5 py-2.5 text-[13px] font-extrabold text-white">پرداخت موفق</button>
            <button onClick={() => pay(false)} className="rounded-lg border border-border px-5 py-2.5 text-[13px] font-bold text-text-strong">انصراف</button>
          </div>
        </>)}
        {state === "loading" && <Loader2 className="mx-auto h-12 w-12 animate-spin text-visa" />}
        {state === "ok" && (<>
          <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-emerald-500" />
          <h1 className="mb-2 text-xl font-extrabold text-text-strong">پرداخت موفق</h1>
          {ref && <p className="mb-4 text-[12px] text-text-muted">کد پیگیری: <span dir="ltr" className="font-bold text-text-strong">{ref}</span></p>}
          <Link href="/account/bookings" className="inline-flex rounded-lg bg-visa px-5 py-2.5 text-[13px] font-extrabold text-white">مشاهده رزروها</Link>
        </>)}
        {state === "fail" && (<>
          <XCircle className="mx-auto mb-4 h-14 w-14 text-danger" />
          <h1 className="mb-4 text-xl font-extrabold text-text-strong">پرداخت ناموفق</h1>
          <Link href="/account/bookings" className="inline-flex rounded-lg border border-border px-5 py-2.5 text-[13px] font-bold text-text-strong">بازگشت به رزروها</Link>
        </>)}
      </div>
    </div>
  );
}
