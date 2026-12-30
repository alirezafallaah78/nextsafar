"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Download, FileText, Image as ImageIcon, Loader2, Pencil, Trash2, UploadCloud, CheckCircle2 } from "lucide-react";
import type { VisaDocument } from "@/types/visa";
import VisaInvoice, { type InvoiceProps } from "./VisaInvoice";
import VisaSteps from "./VisaSteps";
import { loadDraft, saveDraft, putFile, listFiles, deleteFile, MAX_FILE, ACCEPT, prettySize, type VisaDraft, type StoredFile } from "@/lib/visa-booking/draft";
import { formatIn } from "@/lib/date";

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n));
const ORD = ["اول", "دوم", "سوم", "چهارم", "پنجم", "ششم", "هفتم", "هشتم", "نهم"];

interface Props extends InvoiceProps {
  slug: string; visaTitle: string; formFile: string | null; documents: VisaDocument[];
}

export default function VisaDocumentsForm({ slug, visaTitle, formFile, documents, ...invoice }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<VisaDraft | null>(null);
  const [ready, setReady] = useState(false);
  const [files, setFiles] = useState<Record<string, StoredFile[]>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [fail, setFail] = useState<string | null>(null);

  useEffect(() => {
    const d = loadDraft(slug);
    if (!d || !d.pax?.length) { router.replace(`/visas/${slug}/book`); return; }
    setDraft(d); setReady(true);
  }, [slug, router]);

  const refresh = useCallback(async () => {
    const all = await listFiles(slug);
    const map: Record<string, StoredFile[]> = {};
    for (const doc of documents) map[doc.name] = all.filter((f) => f.docName === doc.name);
    setFiles(map);
  }, [slug, documents]);

  useEffect(() => { if (ready) refresh(); }, [ready, refresh]);

  const upload = async (docName: string, list: FileList | null) => {
    if (!list?.length) return;
    setFail(null); setBusy(docName);
    for (const f of Array.from(list)) {
      if (f.size > MAX_FILE) { setFail(`حجم «${f.name}» بیش از ۸ مگابایت است.`); continue; }
      await putFile(slug, docName, f);
    }
    await refresh(); setBusy(null);
  };
  const remove = async (docName: string, id: string) => { setBusy(docName); await deleteFile(id); await refresh(); setBusy(null); };

  const missing = useMemo(() => documents.filter((d) => !(files[d.name]?.length)).map((d) => d.name), [documents, files]);

  const next = () => {
    if (!draft) return;
    if (missing.length) { setFail(`برای این مدارک فایلی بارگذاری نشده است: ${missing.join("، ")}`); return; }
    const docs: Record<string, string[]> = {};
    for (const d of documents) docs[d.name] = (files[d.name] || []).map((f) => f.id);
    saveDraft({ ...draft, docs });
    router.push(`/visas/${slug}/book/review`);
  };

  if (!ready || !draft) return <div className="flex justify-center py-20"><Loader2 className="h-7 w-7 animate-spin text-visa" /></div>;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-7">
        <VisaSteps slug={slug} current={2} />

        <div>
          <h2 className="text-lg font-extrabold text-text-strong md:text-xl">فرم درخواست {visaTitle}</h2>
          <p className="mt-2 text-[12px] leading-6 text-text-muted">
            کاربر گرامی؛ لطفا فرم مربوط به {visaTitle} را به ازای هر نفر از مسافران تکمیل و همراه با دیگر مدارک بارگذاری نمایید.
          </p>
          {formFile && (
            <a href={formFile} target="_blank" rel="noopener noreferrer" download
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-visa/40 bg-visa/5 px-4 py-2 text-[12px] font-extrabold text-visa hover:bg-visa/10">
              <Download className="h-4 w-4" /> دانلود فرم
            </a>
          )}
        </div>

        <div className="flex items-start gap-3 rounded-lg border border-amber-300/60 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <p className="text-[12px] leading-6 text-amber-900">
            کاربر گرامی، لطفاً از صحت اطلاعات وارد شده (شماره موبایل و آدرس ایمیل) خود اطمینان حاصل نمایید، تا در مواقع ضروری امکان تماس و اطلاع‌رسانی به شما فراهم باشد.
          </p>
        </div>

        {/* خلاصه تماس — لیبل کنار مقدار، ۳ ستونی */}
        <section className="rounded-lg border border-border bg-white p-5 shadow-sm md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14px] font-extrabold text-text-strong">اطلاعات تماس</h3>
            <Link href={`/visas/${slug}/book`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-bold text-text-strong hover:bg-bg-sec">
              <Pencil className="h-3.5 w-3.5 text-visa" /> ویرایش اطلاعات مسافران
            </Link>
          </div>
          <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            <KV k="موبایل" v={`${draft.contact.code}${draft.contact.mobile}`} ltr />
            <KV k="ایمیل" v={draft.contact.email} ltr />
            <KV k="تلفن" v={draft.contact.landline || "----"} ltr />
          </div>
        </section>

        {/* خلاصه مسافران — ۳ فیلد در هر خط */}
        {draft.pax.map((p, i) => (
          <section key={i} className="rounded-lg border border-border bg-white p-5 shadow-sm md:p-6">
            <div className="mb-4 flex items-center gap-2">
              <h3 className="text-[14px] font-extrabold text-text-strong">{p.kind === "adult" ? "بزرگسال" : "کودک"} {ORD[i] ?? i + 1}</h3>
              {p.leader && <span className="rounded-full bg-visa/10 px-2.5 py-0.5 text-[11px] font-bold text-visa">سرپرست</span>}
            </div>
            <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              <KV k="نام و نام خانوادگی" v={`${p.firstName} ${p.lastName}`.trim() || "----"} />
              <KV k="کد ملی" v={p.nationalId || "----"} ltr />
              <KV k="موبایل" v={`${p.code}${p.mobile}`} ltr />
              <KV k="تاریخ انقضای پاسپورت" v={formatIn(p.passportExp, "jalali") || "----"} ltr />
              <KV k="تاریخ رفت" v={formatIn(p.travel, "jalali") || "----"} ltr />
              <KV k="تاریخ تولد" v={formatIn(p.birth, "jalali") || "----"} ltr />
              <div className="sm:col-span-2 lg:col-span-3">
                <KV k="آدرس" v={p.address || "----"} />
              </div>
            </div>
          </section>
        ))}

        {/* بارگذاری مدارک — ۲ ستونی */}
        <section className="space-y-4">
          <h3 className="text-lg font-extrabold text-text-strong md:text-xl">بارگذاری مدارک</h3>
          {documents.length === 0 && (
            <p className="rounded-lg border border-border bg-bg-sec p-4 text-[13px] text-text-muted">برای این ویزا مدرکی در وردپرس تعیین نشده است.</p>
          )}
          <div className="grid items-start gap-4 md:grid-cols-2">
            {documents.map((doc) => {
              const list = files[doc.name] || [];
              const ok = list.length > 0;
              return (
                <div key={doc.name} className={`flex h-full flex-col rounded-lg border bg-white p-5 shadow-sm transition ${ok ? "border-emerald-300/70" : "border-border"}`}>
                  <div className="flex items-start gap-2">
                    {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> : <FileText className="mt-0.5 h-4 w-4 shrink-0 text-visa" />}
                    <h4 className="text-[14px] font-extrabold leading-6 text-text-strong">{doc.name}</h4>
                  </div>
                  {doc.note && <p className="mt-2 text-[12px] leading-6 text-text-muted">{doc.note}</p>}

                  {list.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {list.map((f) => (
                        <li key={f.id} className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-bg-sec px-3 py-2">
                          <span className="flex min-w-0 items-center gap-2">
                            {f.type.startsWith("image/") ? <ImageIcon className="h-4 w-4 shrink-0 text-visa" /> : <FileText className="h-4 w-4 shrink-0 text-visa" />}
                            <span className="truncate text-[12px] font-bold text-text-strong">{f.name}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            <span className="text-[11px] text-text-subtle">{prettySize(f.size)}</span>
                            <button type="button" onClick={() => remove(doc.name, f.id)} aria-label="حذف فایل"
                              className="rounded-md p-1 text-text-subtle hover:bg-danger/10 hover:text-danger">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <span className="text-[11px] font-bold text-text-subtle">{ok ? `${fa(list.length)} فایل` : "فایلی انتخاب نشده"}</span>
                    <label className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-[12px] font-extrabold transition ${busy === doc.name ? "bg-bg-sec text-text-subtle" : "bg-visa text-white hover:opacity-90"}`}>
                      {busy === doc.name ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                      {ok ? "افزودن فایل" : "بارگذاری"}
                      <input type="file" multiple accept={ACCEPT} className="hidden" disabled={busy === doc.name}
                        onChange={(e) => { upload(doc.name, e.target.files); e.target.value = ""; }} />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] leading-5 text-text-subtle">
            فایل‌ها تا زمان ثبت نهایی فقط در مرورگر شما نگه‌داری می‌شوند و هیچ اطلاعاتی در سرور ذخیره نمی‌شود. فرمت‌های مجاز: JPG/PNG/WEBP/PDF — حداکثر ۸ مگابایت برای هر فایل.
          </p>
        </section>

        {fail && <p className="rounded-lg border border-danger/40 bg-danger/5 p-3 text-[12px] font-bold text-danger">{fail}</p>}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link href={`/visas/${slug}`} className="rounded-lg border border-border px-6 py-3 text-[13px] font-bold text-text-strong hover:bg-bg-sec">انصراف</Link>
          <button type="button" onClick={next}
            className="inline-flex items-center gap-2 rounded-lg bg-visa px-6 py-3 text-[14px] font-extrabold text-white transition hover:opacity-90">
            ذخیره و ادامه
          </button>
        </div>
      </div>

      <VisaInvoice {...invoice} />
    </div>
  );
}

/** لیبل و مقدار در یک خط — چیدمان باز و مرتب */
function KV({ k, v, ltr }: { k: string; v: string; ltr?: boolean }) {
  return (
    <div className="flex min-w-0 items-baseline gap-2 rounded-lg bg-bg-sec/70 px-3.5 py-2.5">
      <span className="shrink-0 text-[12px] font-bold text-text-subtle">{k}:</span>
      <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold text-text-strong" dir={ltr ? "ltr" : undefined}>{v}</span>
    </div>
  );
}
