"use client"

import { useState } from "react"
import { CheckCircle2, Copy, ExternalLink, Link2, Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/dashboard/panel"
import { useToast } from "@/hooks/use-toast"
import { createLeadPaymentLink, type LeadRecord } from "@/lib/admin-leads"
import { apiError } from "@/lib/tours-api"
import { faNum } from "@/lib/jalali"

export default function PaymentLinkPanel({ lead, onUpdated }: { lead: LeadRecord; onUpdated: () => Promise<void> | void }) {
  const { toast } = useToast()
  const [amount, setAmount] = useState("")
  const [desc, setDesc] = useState("")
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(!lead.payment)
  const p = lead.payment

  const submit = async () => {
    const n = Math.round(Number(amount))
    if (!Number.isFinite(n) || n <= 0) {
      toast({ variant: "destructive", title: "مبلغ معتبر وارد کنید", description: "مبلغ به تومان" })
      return
    }
    setBusy(true)
    try {
      const res = await createLeadPaymentLink(lead.id, n, desc.trim() || undefined)
      toast({ title: res?.reused ? "همان لینک قبلی (مبلغ تغییری نکرده)" : "لینک پرداخت ساخته شد", description: "لینک برای مشتری پیامک شد" })
      setEditing(false)
      setAmount("")
      setDesc("")
      await onUpdated()
    } catch (e) {
      toast({ variant: "destructive", title: "ساخت لینک ناموفق", description: apiError(e) })
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    if (!p?.gatewayUrl) return
    try {
      await navigator.clipboard.writeText(p.gatewayUrl)
      toast({ title: "لینک کپی شد" })
    } catch {
      toast({ variant: "destructive", title: "کپی ناموفق — دستی کپی کنید" })
    }
  }

  return (
    <Panel
      title="لینک پرداخت"
      description="ثبت قیمت → ساخت سفارش → لینک پرداخت امن → پیامک به مشتری"
      action={p && !editing ? (
        <Button variant="outline" size="sm" className="rounded-sm" onClick={() => setEditing(true)}>
          <Link2 className="ml-1 h-4 w-4" />لینک جدید
        </Button>
      ) : undefined}
    >
      {p && !editing ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {faNum(Number(p.amountToman || 0).toLocaleString("en-US"))} تومان
            </span>
            {p.mock && <Badge variant="outline">آزمایشی (mock)</Badge>}
            {p.orderNumber && <span className="text-[11px] text-muted-foreground" dir="ltr">{p.orderNumber}</span>}
          </div>
          {p.description && <p className="text-sm text-foreground">{p.description}</p>}
          <div className="flex items-center gap-2">
            <Input readOnly value={p.gatewayUrl} dir="ltr" className="h-10 flex-1 rounded-md font-mono text-xs" />
            <Button variant="outline" size="icon" className="h-10 w-10 shrink-0 rounded-md" onClick={copy} aria-label="کپی لینک">
              <Copy className="h-4 w-4" />
            </Button>
            <Button asChild variant="outline" size="icon" className="h-10 w-10 shrink-0 rounded-md" aria-label="باز کردن لینک">
              <a href={p.gatewayUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" /></a>
            </Button>
          </div>
          <p className="text-[11px] leading-5 text-muted-foreground">
            لینک برای مشتری پیامک شده است. پس از پرداخت، وضعیت سفارش خودکار «پرداخت شده» می‌شود.
            با ساخت لینک جدید، لینک قبلی باطل می‌شود.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-[180px_1fr]">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-muted-foreground">مبلغ (تومان)</label>
              <Input
                type="number" min={1} inputMode="numeric" dir="ltr"
                placeholder="مثلاً 12500000"
                value={amount} onChange={(e) => setAmount(e.target.value)}
                className="h-10 rounded-md"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-muted-foreground">شرح (اختیاری — پیش‌فرض از خود لید)</label>
              <Input
                placeholder={lead.type === "flight_query" ? "بلیط پرواز تهران ← استانبول — ۲۵ دی" : lead.type === "hotel_query" ? "رزرو هتل … — ۳ شب، ۲ بزرگسال" : "شرح خدمات"}
                value={desc} onChange={(e) => setDesc(e.target.value)}
                className="h-10 rounded-md"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={submit} disabled={busy} className="h-10 rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark">
              {busy ? <Loader2 className="ml-1 h-4 w-4 animate-spin" /> : <Link2 className="ml-1 h-4 w-4" />}
              {busy ? "در حال ساخت…" : "ساخت لینک پرداخت + پیامک"}
            </Button>
            {p && editing && (
              <Button variant="ghost" className="h-10 rounded-sm" onClick={() => setEditing(false)}>انصراف</Button>
            )}
          </div>
          <p className="text-[11px] leading-5 text-muted-foreground">
            سفارش با مبلغ بالا ساخته می‌شود (ذخیره به ریال، درگاه طبق تنظیمات). مشتری با پرداخت، قیمت را تأیید می‌کند.
          </p>
        </div>
      )}
    </Panel>
  );
}
