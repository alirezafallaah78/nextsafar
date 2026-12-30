"use client"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { format } from "date-fns-jalali"
import { Loader2, Search, ShoppingCart } from "lucide-react"
import { Panel } from "@/components/dashboard/panel"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { fetchOrders, ORDER_FA, ORDER_TONE, type AdminOrder } from "@/lib/admin-commerce"

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n))
const dt = (s?: string) => { try { return s ? format(new Date(s), "yyyy/MM/dd HH:mm") : "—" } catch { return "—" } }

export default function OrdersPage() {
  const [rows, setRows] = useState<AdminOrder[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState("")
  const [q, setQ] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await fetchOrders({ status, q }); setRows(r.data || []); setTotal(r.meta?.total || 0) } catch { setRows([]) }
    setLoading(false)
  }, [status, q])
  useEffect(() => { load() }, [load])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><ShoppingCart className="h-6 w-6 text-primary" /> سفارش‌ها</h1>
        <p className="mt-1 text-sm text-muted-foreground">{fa(total)} سفارش — دادهٔ زنده از Core</p>
      </div>

      <Panel title="فیلتر">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label className="text-xs">وضعیت</label>
            <select value={status} onChange={e => setStatus(e.target.value)} className="flex h-10 w-52 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">همه</option>
              {Object.entries(ORDER_FA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs">جستجو (شماره سفارش / موبایل / ایمیل)</label>
            <Input value={q} onChange={e => setQ(e.target.value)} className="w-72" dir="ltr" />
          </div>
          <Button onClick={load}><Search className="h-4 w-4" /> اعمال</Button>
        </div>
      </Panel>

      <Panel title="لیست سفارش‌ها">
        {loading ? <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">سفارشی یافت نشد.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-right text-xs text-muted-foreground">
                <th className="p-2.5">شماره</th><th className="p-2.5">مشتری</th><th className="p-2.5">آیتم</th>
                <th className="p-2.5">مبلغ</th><th className="p-2.5">وضعیت سفارش</th><th className="p-2.5">پرداخت</th><th className="p-2.5">تاریخ</th>
              </tr></thead>
              <tbody>
                {rows.map(o => (
                  <tr key={o.id} className="border-b border-border/60 hover:bg-muted/30">
                    <td className="p-2.5"><Link href={`/orders/${o.id}`} className="font-bold text-primary" dir="ltr">{o.orderNumber}</Link></td>
                    <td className="p-2.5 text-[12px]">{o.user?.firstName || ""} {o.user?.lastName || ""}<div className="text-muted-foreground" dir="ltr">{o.user?.mobile || o.user?.email || "—"}</div></td>
                    <td className="p-2.5 text-[12px]">{o.items?.[0]?.itemName || "—"}{o.items?.length > 1 ? ` +${fa(o.items.length - 1)}` : ""}</td>
                    <td className="p-2.5 font-bold tabular-nums">{fa(o.finalAmount)} <span className="text-[11px] text-muted-foreground">{o.currency === "IRR" ? "ریال" : o.currency}</span></td>
                    <td className="p-2.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${ORDER_TONE[o.status] || "bg-muted"}`}>{ORDER_FA[o.status] || o.status}</span></td>
                    <td className="p-2.5 text-[11px]">{o.payments?.[0]?.status || "—"}</td>
                    <td className="p-2.5 text-[12px] tabular-nums">{dt(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
