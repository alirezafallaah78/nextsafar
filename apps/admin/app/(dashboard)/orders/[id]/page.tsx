"use client"
import { use, useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { format } from "date-fns-jalali"
import { FileText, Loader2 } from "lucide-react"
import { Panel } from "@/components/dashboard/panel"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { fetchOrder, setOrderStatus, ORDER_FA, ORDER_TONE, PAY_FA, PAY_TONE } from "@/lib/admin-commerce"

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n))
const dt = (s?: string) => { try { return s ? format(new Date(s), "yyyy/MM/dd HH:mm") : "—" } catch { return "—" } }

export default function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { toast } = useToast()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [next, setNext] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    try { setData(await fetchOrder(id)) } catch { setData(null) }
    setLoading(false)
  }, [id])
  useEffect(() => { load() }, [load])

  const change = async () => {
    if (!next) return
    try { await setOrderStatus(id, next, "admin"); toast({ title: "وضعیت به‌روزرسانی شد" }); setNext(""); load() }
    catch (e: any) { toast({ title: "خطا", description: e?.response?.data?.message || "ناموفق", variant: "destructive" }) }
  }

  if (loading) return <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
  if (!data?.order) return <p className="py-16 text-center text-sm text-muted-foreground">سفارش یافت نشد.</p>
  const o = data.order; const c = data.visaCase

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" dir="ltr">{o.orderNumber}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{dt(o.createdAt)} — {o.user?.firstName} {o.user?.lastName} ({o.user?.mobile || o.user?.email})</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-[12px] font-bold ${ORDER_TONE[o.status] || "bg-muted"}`}>{ORDER_FA[o.status] || o.status}</span>
      </div>

      <Panel title="اقلام">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-right text-xs text-muted-foreground"><th className="p-2.5">نوع</th><th className="p-2.5">شرح</th><th className="p-2.5">تعداد</th><th className="p-2.5">فی</th><th className="p-2.5">جمع</th></tr></thead>
          <tbody>{o.items?.map((i: any) => (
            <tr key={i.id} className="border-b border-border/60"><td className="p-2.5">{i.itemType}</td><td className="p-2.5 font-bold">{i.itemName}</td><td className="p-2.5 tabular-nums">{fa(i.quantity)}</td><td className="p-2.5 tabular-nums">{fa(i.unitPrice)}</td><td className="p-2.5 font-bold tabular-nums">{fa(i.totalPrice)}</td></tr>
          ))}</tbody>
        </table>
        <div className="mt-3 flex justify-end text-sm font-black">قابل پرداخت: {fa(o.finalAmount)} {o.currency === "IRR" ? "ریال" : o.currency}</div>
      </Panel>

      <Panel title="پرداخت‌ها">
        {o.payments?.length ? o.payments.map((p: any) => (
          <div key={p.id} className="mb-2 flex flex-wrap items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-[12px]">
            <span className={`rounded-full px-2 py-0.5 font-bold ${PAY_TONE[p.status] || "bg-muted"}`}>{PAY_FA[p.status] || p.status}</span>
            <span className="font-bold tabular-nums">{fa(p.amount)} {p.currency === "IRT" ? "تومان" : "ریال"}</span>
            <span className="text-muted-foreground">{p.gatewayName}</span>
            {p.gatewayRefId && <span dir="ltr">ref: {p.gatewayRefId}</span>}
            <span className="text-muted-foreground">{dt(p.paidAt || p.createdAt)}</span>
            {p.gatewayMessage && <span className="text-muted-foreground" dir="ltr">{p.gatewayMessage}</span>}
          </div>
        )) : <p className="text-sm text-muted-foreground">پرداختی ثبت نشده.</p>}
      </Panel>

      {c && (
        <Panel title={`پرونده ویزا — ${c.caseNumber}`} description={c.visaType?.title}>
          <p className="mb-3 text-[12px] text-muted-foreground">وضعیت: {c.status} | متقاضی: {c.applicantName}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {c.documents?.map((d: any) => (
              <a key={d.id} href={`${process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1$/, "") || "http://localhost:3000"}${d.fileUrl}`} target="_blank" rel="noreferrer"
                className="flex items-center gap-2 rounded-md border border-border/60 px-3 py-2 text-[12px] hover:bg-muted/40">
                <FileText className="h-4 w-4 shrink-0 text-primary" /><span className="truncate">{d.fileName}</span>
              </a>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="تغییر وضعیت">
        <div className="flex flex-wrap items-end gap-3">
          <select value={next} onChange={e => setNext(e.target.value)} className="flex h-10 w-56 rounded-md border border-input bg-background px-3 text-sm">
            <option value="">انتخاب وضعیت</option>
            {Object.entries(ORDER_FA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <Button onClick={change} disabled={!next}>ثبت</Button>
          <Link href="/orders" className="text-sm text-muted-foreground hover:text-foreground">بازگشت</Link>
        </div>
      </Panel>
    </div>
  )
}
