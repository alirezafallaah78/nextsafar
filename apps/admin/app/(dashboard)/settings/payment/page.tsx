"use client"

import { useEffect, useState } from "react"
import { Loader2, Save, ToggleLeft, ToggleRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { SettingsLayout } from "@/components/settings/settings-layout"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"

const DEFAULTS = {
  provider: "zarinpal", enabled: false,
  zarinpal: { merchant_id: "", sandbox: true, currency: "IRT" },
  callback_url: "", min_amount: 0, max_amount: 0,
}

export default function PaymentSettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<any>(DEFAULTS)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<any>(null)

  const load = async () => {
    setLoading(true)
    try { const { data } = await api.get("admin/settings/payment"); setForm({ ...DEFAULTS, ...data, zarinpal: { ...DEFAULTS.zarinpal, ...(data.zarinpal || {}) } }) }
    catch (e: any) { toast({ title: "خطا", description: e?.response?.data?.message || "بارگذاری ناموفق", variant: "destructive" }) }
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const up = (p: any) => setForm((f: any) => ({ ...f, ...p }))
  const upZ = (p: any) => setForm((f: any) => ({ ...f, zarinpal: { ...f.zarinpal, ...p } }))

  const runTest = async () => {
    setTesting(true); setTestResult(null)
    try {
      const { data } = await api.post("admin/settings/payment/test")
      const r = data?.data ?? data
      setTestResult(r)
      toast({ title: r?.issues?.length ? "درگاه آماده نیست" : "درگاه آماده است", description: (r?.issues || []).join(" · ") || "تنظیمات و دسترسی بررسی شد", variant: r?.issues?.length ? "destructive" : undefined })
    } catch (e: any) { toast({ title: "تست ناموفق", description: e?.response?.data?.message || "خطا در تست اتصال", variant: "destructive" }) }
    setTesting(false)
  }

  const save = async () => {
    setSaving(true)
    try {
      await api.patch("admin/settings/payment", form)
      toast({ title: "ذخیره شد", description: "تنظیمات زرین‌پال ذخیره شد" })
      load()
    } catch (e: any) { toast({ title: "خطا", description: e?.response?.data?.message || "ذخیره ناموفق", variant: "destructive" }) }
    setSaving(false)
  }

  if (loading) return <SettingsLayout title="درگاه پرداخت" description="..."><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></SettingsLayout>

  return (
    <SettingsLayout title="درگاه پرداخت (زرین‌پال)" description="اتصال به زرین‌پال v4 — مرچنت، سندباکس و آدرس بازگشت">
      <Panel title="وضعیت درگاه">
        <div className="flex items-center justify-between rounded-md border border-border bg-background p-4">
          <div>
            <p className="text-sm font-bold">فعال‌سازی پرداخت آنلاین</p>
            <p className="mt-1 text-xs text-muted-foreground">در صورت غیرفعال بودن، شروع پرداخت انجام نمی‌شود</p>
          </div>
          <button type="button" onClick={() => up({ enabled: !form.enabled })} className="text-muted-foreground hover:text-primary">
            {form.enabled ? <ToggleRight className="h-8 w-8 text-primary" /> : <ToggleLeft className="h-8 w-8" />}
          </button>
        </div>
        <div className="mt-4 space-y-2">
          <Label className="text-xs font-bold text-muted-foreground">ارائه‌دهنده درگاه</Label>
          <Select value={form.provider || "zarinpal"} onChange={(e) => up({ provider: e.target.value })}>
            <option value="zarinpal">زرین‌پال (واقعی)</option>
            <option value="mock">درگاه تست (Mock)</option>
          </Select>
          <p className="text-[10px] text-muted-foreground">برای آزمایش بدون مرچنت، «درگاه تست» را انتخاب و فعال کنید.</p>
        </div>
      </Panel>

      <Panel title="زرین‌پال">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label className="text-xs font-bold text-muted-foreground">Merchant ID (36 کاراکتر)</Label>
            <Input dir="ltr" value={form.zarinpal.merchant_id || ""} onChange={(e) => upZ({ merchant_id: e.target.value })} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">واحد پول درگاه</Label>
            <Select value={form.zarinpal.currency} onChange={(e) => upZ({ currency: e.target.value })}>
              <option value="IRT">تومان (IRT)</option>
              <option value="IRR">ریال (IRR)</option>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">محیط سندباکس (تست)</Label>
            <Select value={form.zarinpal.sandbox ? "1" : "0"} onChange={(e) => upZ({ sandbox: e.target.value === "1" })}>
              <option value="1">سندباکس (تست)</option>
              <option value="0">واقعی (Production)</option>
            </Select>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label className="text-xs font-bold text-muted-foreground">آدرس بازگشت (Callback URL)</Label>
            <Input dir="ltr" value={form.callback_url || ""} onChange={(e) => up({ callback_url: e.target.value })} placeholder="https://your-domain.com/payment/callback" />
            <p className="text-[10px] text-muted-foreground">خالی بگذارید تا از آدرس فرانت + /payment/callback استفاده شود.</p>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">حداقل مبلغ (به واحد درگاه)</Label>
            <Input type="number" dir="ltr" value={form.min_amount ?? 0} onChange={(e) => up({ min_amount: Number(e.target.value) })} />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">حداکثر مبلغ (به واحد درگاه)</Label>
            <Input type="number" dir="ltr" value={form.max_amount ?? 0} onChange={(e) => up({ max_amount: Number(e.target.value) })} />
          </div>
        </div>
      </Panel>

      <Panel title="تست اتصال" description="بررسی تنظیمات و دسترسی به درگاه — بدون ایجاد پرداخت">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={runTest} disabled={testing}>
            {testing ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : null}تست اتصال
          </Button>
          {testResult && (
            <div className="text-xs">
              <span className={testResult.issues?.length ? "font-bold text-danger" : "font-bold text-success"}>
                {testResult.issues?.length ? "آماده نیست" : "آماده است"}
              </span>
              <span className="mr-3 text-muted-foreground">
                مرچنت: {testResult.merchantConfigured ? "✓" : "✗"} · دسترسی درگاه: {testResult.gatewayReachable ? "✓" : "✗"} · سندباکس: {testResult.sandbox ? "بله" : "خیر"}
              </span>
              {!!testResult.warnings?.length && (
                <ul className="mt-2 list-disc space-y-1 pr-5 text-muted-foreground">
                  {testResult.warnings.map((w: string, k: number) => <li key={k}>{w}</li>)}
                </ul>
              )}
              {!!testResult.issues?.length && (
                <ul className="mt-2 list-disc space-y-1 pr-5 text-danger">
                  {testResult.issues.map((i: string, k: number) => <li key={k}>{i}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>
      </Panel>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving}>{saving ? "در حال ذخیره..." : <><Save className="ml-2 h-4 w-4" />ذخیره</>}</Button>
      </div>
    </SettingsLayout>
  )
}
