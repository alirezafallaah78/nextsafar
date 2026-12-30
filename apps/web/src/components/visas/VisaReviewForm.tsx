"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileText, Loader2, ShieldCheck } from "lucide-react";
import VisaInvoice, { type InvoiceProps } from "./VisaInvoice";
import VisaSteps from "./VisaSteps";
import { loadDraft, saveDraft, listFiles, clearDraft, clearFiles, prettySize, type VisaDraft, type StoredFile } from "@/lib/visa-booking/draft";
import { formatIn } from "@/lib/date";

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n));

export default function VisaReviewForm({ slug, visaTitle, ...invoice }: InvoiceProps & { slug: string; visaTitle: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<VisaDraft | null>(null);
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [ready, setReady] = useState(false);
  const [sending, setSending] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const [done, setDone] = useState<{ reference: string; total: number | null; label: string } | null>(null);

  useEffect(() => {
    const d = loadDraft(slug);
    if (!d?.pax?.length) { router.replace(`/visas/${slug}/book`); return; }
    setDraft(d);
    listFiles(slug).then((f) => { setFiles(f); setReady(true); });
  }, [slug, router]);

  const submit = async () => {
    if (!draft) return;
    setFail(null); setSending(true);
    try {
      const key = draft.submitKey || crypto.randomUUID();
      if (!draft.submitKey) { saveDraft({ ...draft, submitKey: key }); setDraft({ ...draft, submitKey: key }); }
      const fd = new FormData();
      fd.set("slug", slug);
      fd.set("payload", JSON.stringify({
        variantId: draft.variantId, variantType: draft.variantType,
        adults: draft.adults, children: draft.children, contact: draft.contact, pax: draft.pax, idempotencyKey: key,
      }));
      for (const f of files) fd.append(`doc::${f.docName}`, new File([f.blob], f.name, { type: f.type }));
      const res = await fetch("/api/visa-booking", { method: "POST", body: fd });
      const j = await res.json().catch(() => null);
      if (!res.ok || !j?.success) { setFail(j?.message || "ثبت نهایی ناموفق بود. دوباره تلاش کنید."); setSending(false); return; }
      await clearFiles(slug); clearDraft(slug);
      if (j.data.gatewayUrl) {
        setRedirecting(true);
        window.location.assign(j.data.gatewayUrl);
        return;
      }
      setDone({ reference: j.data.reference, total: j.data.totalDisplay ?? invoice.total, label: j.data.display_label ?? invoice.unitLabel });
    } catch { setFail("ارتباط با سرور برقرار نشد."); }
    setSending(false);
  };

  if (done) {
    return (
      <div className="mx-auto max-w-xl rounded-lg border border-border bg-white p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-emerald-500" />
        <h2 className="text-xl font-extrabold text-text-strong">درخواست شما ثبت شد</h2>
        <p className="mt-2 text-[13px] leading-6 text-text-muted">کارشناسان ما به‌زودی برای تکمیل مراحل و پرداخت با شما تماس می‌گیرند.</p>
        <div className="mt-5 space-y-2 rounded-lg bg-bg-sec p-4 text-[13px]">
          <div className="flex items-center justify-between"><span className="text-text-muted">کد پیگیری</span><span className="font-bold tabular-nums text-text-strong" dir="ltr">{done.reference.slice(0, 8)}</span></div>
          {done.total != null && <div className="flex items-center justify-between"><span className="text-text-muted">مبلغ</span><span className="font-black tabular-nums text-visa">{fa(done.total)} {done.label}</span></div>}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/account/bookings" className="rounded-lg bg-visa px-5 py-2.5 text-[13px] font-extrabold text-white">درخواست‌های من</Link>
          <Link href={`/visas/${slug}`} className="rounded-lg border border-border px-5 py-2.5 text-[13px] font-bold text-text-strong">بازگشت به ویزا</Link>
        </div>
      </div>
    );
  }

  if (!ready || !draft) return <div className="flex justify-center py-20"><Loader2 className="h-7 w-7 animate-spin text-visa" /></div>;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        <VisaSteps slug={slug} current={3} />
        <div>
          <h2 className="text-lg font-extrabold text-text-strong md:text-xl">تأیید نهایی درخواست</h2>
          <p className="mt-1 text-[12px] leading-6 text-text-muted">تا این مرحله هیچ اطلاعاتی در سرور ذخیره نشده است. با زدن دکمه، سفارش و مدارک ثبت و به درگاه پرداخت منتقل می‌شوید.</p>
        </div>

        <section className="rounded-lg border border-border bg-white p-4 shadow-sm md:p-5">
          <h3 className="mb-3 text-[14px] font-extrabold text-text-strong">مسافران</h3>
          <ul className="space-y-2 text-[13px]">
            {draft.pax.map((p, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/60 bg-bg-sec px-3 py-2">
                <span className="font-bold text-text-strong">{p.firstName} {p.lastName} {p.leader && <span className="ms-1 rounded-full bg-visa/10 px-2 py-0.5 text-[11px] text-visa">سرپرست</span>}</span>
                <span className="text-[12px] text-text-muted" dir="ltr">رفت: {formatIn(p.travel, "jalali")}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-border bg-white p-4 shadow-sm md:p-5">
          <h3 className="mb-3 text-[14px] font-extrabold text-text-strong">مدارک ({fa(files.length)} فایل)</h3>
          <ul className="space-y-2">
            {files.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 rounded-md border border-border/60 bg-bg-sec px-3 py-2 text-[12px]">
                <span className="flex min-w-0 items-center gap-2"><FileText className="h-4 w-4 shrink-0 text-visa" /><span className="truncate font-bold text-text-strong">{f.docName} — {f.name}</span></span>
                <span className="shrink-0 text-text-subtle">{prettySize(f.size)}</span>
              </li>
            ))}
          </ul>
        </section>

        {fail && <p className="rounded-lg border border-danger/40 bg-danger/5 p-3 text-[12px] font-bold text-danger">{fail}</p>}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link href={`/visas/${slug}/book/documents`} className="rounded-lg border border-border px-6 py-3 text-[13px] font-bold text-text-strong hover:bg-bg-sec">بازگشت</Link>
          <button type="button" onClick={submit} disabled={sending || redirecting}
            className="inline-flex items-center gap-2 rounded-lg bg-visa px-6 py-3 text-[14px] font-extrabold text-white transition hover:opacity-90 disabled:opacity-50">
            {sending || redirecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} {redirecting ? "در حال انتقال به درگاه…" : "ثبت نهایی و پرداخت"}
          </button>
        </div>
      </div>
      <VisaInvoice {...invoice} />
    </div>
  );
}
