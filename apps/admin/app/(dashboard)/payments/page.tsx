"use client"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { format } from "date-fns-jalali"
import { CreditCard, Loader2 } from "lucide-react"
import { Panel } from "@/components/dashboard/panel"
import { Button } from "@/components/ui/button"
import { fetchPayments, PAY_FA, PAY_TONE, type AdminPayment } from "@/lib/admin-commerce"

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n))
const dt = (s?: string) => { try { return s ? format(new Date(s), "yyyy/MM/dd HH:mm") : "—" } catch { return "—" } }

export default function PaymentsPage() {
  const [rows, setRows] = useState<AdminPayment[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await fetchPayments({ status }); setRows(r.data || []); setTotal(r.meta?.total || 0) } catch { setRows([]) }
    setLoading(false)
  }, [status])
  useEffect(() => { load() }, [load])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><CreditCard className="h-6 w-6 text-primary" /> پرداخت‌ها</h1>
        <p className="mt-1 text-sm text-muted-foreground">{fa(total)} تراکنش — دادهٔ زنده از Core</p>
      </div>

      <Panel title="فیلتر">
        <div className="flex flex-wrap items-end gap-3">
          <select value={status} onChange={e => setStatus(e.target.value)} className="flex h-10 w-56 rounded-md border border-input bg-background px-3 text-sm">
            <option value="">همه</option>
            {Object.entries(PAY_FA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <Button onClick={load}>اعمال</Button>
        </div>
      </Panel>

      <Panel title="لیست پرداخت‌ها">
        {loading ? <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">پرداختی یافت نشد.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-right text-xs text-muted-foreground">
                <th className="p-2.5">سفارش</th><th className="p-2.5">مشتری</th><th className="p-2.5">مبلغ</th>
                <th className="p-2.5">وضعیت</th><th className="p-2.5">درگاه</th><th className="p-2.5">کد پیگیری</th><th className="p-2.5">تاریخ</th>
              </tr></thead>
              <tbody>
                {rows.map(p => (
                  <tr key={p.id} className="border-b border-border/60 hover:bg-muted/30">
                    <td className="p-2.5">{p.order ? <Link href={`/orders/${p.order.id}`} className="font-bold text-primary" dir="ltr">{p.order.orderNumber}</Link> : "—"}</td>
                    <td className="p-2.5 text-[12px]" dir="ltr">{p.order?.user?.mobile || p.order?.user?.email || "—"}</td>
                    <td className="p-2.5 font-bold tabular-nums">{fa(p.amount)} <span className="text-[11px] text-muted-foreground">{p.currency === "IRT" ? "تومان" : "ریال"}</span></td>
                    <td className="p-2.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${PAY_TONE[p.status] || "bg-muted"}`}>{PAY_FA[p.status] || p.status}</span></td>
                    <td className="p-2.5 text-[12px]">{p.gatewayName || "—"}</td>
                    <td className="p-2.5 text-[12px]" dir="ltr">{p.gatewayRefId || "—"}</td>
                    <td className="p-2.5 text-[12px] tabular-nums">{dt(p.paidAt || p.createdAt)}</td>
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
