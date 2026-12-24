"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function PaymentCallbackPage() {
  const [state, setState] = useState<"loading" | "ok" | "fail">("loading");
  const [ref, setRef] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const authority = q.get("Authority") || q.get("authority") || "";
    const status = q.get("Status") || q.get("status") || "";
    fetch("/api/payment/zarinpal/verify", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ authority, status }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.success) { setState("ok"); setRef(d?.data?.refId || ""); }
        else { setState("fail"); setMsg(d?.data?.message || "پرداخت ناموفق بود"); }
      })
      .catch(() => { setState("fail"); setMsg("خطا در تأیید پرداخت"); });
  }, []);

  return (
    <div className="ns-container min-h-[70vh] flex items-center justify-center py-16">
      <div className="text-center max-w-md mx-auto ns-card p-8">
        {state === "loading" && (<><Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin text-primary" /><p className="text-sm text-text-muted">در حال تأیید پرداخت…</p></>)}
        {state === "ok" && (<>
          <CheckCircle2 className="w-14 h-14 mx-auto mb-4 text-green-600" />
          <h1 className="text-xl font-extrabold text-text-strong mb-2">پرداخت موفق</h1>
          <p className="text-sm text-text-muted mb-1">سفارش شما پرداخت شد.</p>
          {ref && <p className="text-xs text-text-muted mb-4">کد پیگیری: <span dir="ltr" className="font-bold text-text-strong">{ref}</span></p>}
          <Link href="/account/bookings" className="ns-btn ns-btn-primary inline-flex mt-2">مشاهده سفارش‌ها</Link>
        </>)}
        {state === "fail" && (<>
          <XCircle className="w-14 h-14 mx-auto mb-4 text-danger" />
          <h1 className="text-xl font-extrabold text-text-strong mb-2">پرداخت ناموفق</h1>
          <p className="text-sm text-text-muted mb-4">{msg}</p>
          <Link href="/account/bookings" className="ns-btn ns-btn-outline inline-flex">بازگشت به سفارش‌ها</Link>
        </>)}
      </div>
    </div>
  );
}
