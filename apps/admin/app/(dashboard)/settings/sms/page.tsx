"use client"

import { useEffect, useState } from "react"
import { CheckCircle2, Loader2, Save, Send, ToggleLeft, ToggleRight, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { SettingsLayout } from "@/components/settings/settings-layout"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"

const PROVIDERS = [
  { value: "meli_payamak", label: "ملی پیامک", url: "https://melipayamak.com" },
  { value: "kavenegar", label: "کاوه‌نگار", url: "https://kavenegar.com" },
  { value: "disabled", label: "غیرفعال", url: "" },
]

export default function SmsSettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testTo, setTestTo] = useState("")
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [form, setForm] = useState<any>({ provider: "meli_payamak", enabled: true, signature: "", kavenegar: {}, meli: {} })

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("admin/settings/sms")
      setForm({ ...data, kavenegar: { ...data.kavenegar, api_key: "" }, meli: { ...data.meli, password: "" } })
    } catch (e: any) {
      toast({ title: "خطا", description: e?.response?.data?.message || "بارگذاری ناموفق (ابتدا وارد ادمین شوید)", variant: "destructive" })
    }
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const up = (patch: any) => setForm((f: any) => ({ ...f, ...patch }))
  const upK = (patch: any) => setForm((f: any) => ({ ...f, kavenegar: { ...f.kavenegar, ...patch } }))
  const upM = (patch: any) => setForm((f: any) => ({ ...f, meli: { ...f.meli, ...patch } }))

  const save = async () => {
    setSaving(true)
    try {
      await api.patch("admin/settings/sms", {
        provider: form.provider, enabled: form.enabled, signature: form.signature,
        kavenegar: { sender: form.kavenegar.sender || "", template: form.kavenegar.template || "", ...(form.kavenegar.api_key ? { api_key: form.kavenegar.api_key } : {}) },
        meli: { username: form.meli.username || "", sender: form.meli.sender || "", body_id: Number(form.meli.body_id) || 0, ...(form.meli.password ? { password: form.meli.password } : {}) },
      })
      toast({ title: "ذخیره شد", description: "تنظیمات پیامک ذخیره شد" })
      load()
    } catch (e: any) {
      toast({ title: "خطا", description: e?.response?.data?.message || "ذخیره ناموفق", variant: "destructive" })
    }
    setSaving(false)
  }

  const test = async () => {
    setTesting(true); setTestResult(null)
    try {
      const { data } = await api.post("admin/settings/sms/test", testTo ? { to: testTo } : {})
      setTestResult(data)
    } catch (e: any) {
      setTestResult({ success: false, message: e?.response?.data?.message || "تست ناموفق" })
    }
    setTesting(false)
  }

  if (loading) return <SettingsLayout title="تنظیمات پیامک (SMS)" description="..."><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></SettingsLayout>

  return (
    <SettingsLayout title="تنظیمات پیامک (SMS)" description="پروایدر پیامک برای ارسال کد تایید و اعلان‌ها — ملی پیامک یا کاوه‌نگار">
      <Panel title="وضعیت سرویس">
        <div className="flex items-center justify-between rounded-md border border-border bg-background p-4">
          <div>
            <p className="text-sm font-bold">فعال‌سازی سرویس پیامک</p>
            <p className="mt-1 text-xs text-muted-foreground">در صورت غیرفعال بودن، پیامی ارسال نمی‌شود</p>
          </div>
          <button type="button" onClick={() => up({ enabled: !form.enabled })} className="text-muted-foreground hover:text-primary">
            {form.enabled ? <ToggleRight className="h-8 w-8 text-primary" /> : <ToggleLeft className="h-8 w-8" />}
          </button>
        </div>
      </Panel>

      <Panel title="پروایدر">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">انتخاب پروایدر</Label>
            <Select value={form.provider} onChange={(e) => up({ provider: e.target.value })}>
              {PROVIDERS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </Select>
          </div>

          {form.provider === "kavenegar" && (
            <div className="grid gap-4 md:grid-cols-2 rounded-md border border-border bg-muted/30 p-4">
              <div className="space-y-2 md:col-span-2">
                <Label className="text-xs font-bold text-muted-foreground">کلید API {form.kavenegar.has_key && <span className="text-success">(ذخیره شده: {form.kavenegar.api_key_masked})</span>}</Label>
                <Input type="password" dir="ltr" value={form.kavenegar.api_key || ""} onChange={(e) => upK({ api_key: e.target.value })} placeholder={form.kavenegar.has_key ? "برای تغییر، کلید جدید وارد کنید" : "API-KEY"} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground">شماره ارسال‌کننده</Label>
                <Input dir="ltr" value={form.kavenegar.sender || ""} onChange={(e) => upK({ sender: e.target.value })} placeholder="10004346" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground">نام پترن (template) کد تایید</Label>
                <Input dir="ltr" value={form.kavenegar.template || ""} onChange={(e) => upK({ template: e.target.value })} placeholder="nextsafar-otp" />
              </div>
              <p className="md:col-span-2 text-xs text-muted-foreground">در کاوه‌نگار یک پترن با توکن %token بسازید و نامش را اینجا وارد کنید.</p>
            </div>
          )}

          {form.provider === "meli_payamak" && (
            <div className="grid gap-4 md:grid-cols-2 rounded-md border border-border bg-muted/30 p-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground">نام کاربری</Label>
                <Input dir="ltr" value={form.meli.username || ""} onChange={(e) => upM({ username: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground">رمز عبور {form.meli.has_password && <span className="text-success">(ذخیره شده: {form.meli.password_masked})</span>}</Label>
                <Input type="password" dir="ltr" value={form.meli.password || ""} onChange={(e) => upM({ password: e.target.value })} placeholder={form.meli.has_password ? "برای تغییر، رمز جدید وارد کنید" : "••••••••"} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground">شماره ارسال‌کننده</Label>
                <Input dir="ltr" value={form.meli.sender || ""} onChange={(e) => upM({ sender: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground">کد پترن (bodyId) کد تایید</Label>
                <Input type="number" dir="ltr" value={form.meli.body_id ?? 0} onChange={(e) => upM({ body_id: e.target.value })} />
              </div>
              <p className="md:col-span-2 text-xs text-muted-foreground">در پنل ملی پیامک یک «پترن» با یک پارامتر بسازید و کد آن را اینجا وارد کنید.</p>
            </div>
          )}

          {form.provider !== "disabled" && (
            <div className="space-y-2">
              <Label className="text-xs font-bold text-muted-foreground">امضای پیامک (انتهای پیام‌های اعلان)</Label>
              <Input value={form.signature || ""} onChange={(e) => up({ signature: e.target.value })} />
            </div>
          )}
        </div>
      </Panel>

      {testResult && (
        <div className={`flex items-start gap-3 rounded-md border p-4 ${testResult.success ? "border-success/30 bg-success/5" : "border-danger/30 bg-danger/5"}`}>
          {testResult.success ? <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" /> : <XCircle className="mt-0.5 h-5 w-5 text-danger" />}
          <p className={`text-sm font-bold ${testResult.success ? "text-success" : "text-danger"}`}>{testResult.message}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Input dir="ltr" className="w-40" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="0912… (اختیاری)" />
          <Button onClick={test} disabled={testing || !form.enabled} variant="outline">
            {testing ? <><Loader2 className="ml-2 h-4 w-4 animate-spin" />در حال تست...</> : <><Send className="ml-2 h-4 w-4" />تست اتصال</>}
          </Button>
        </div>
        <Button onClick={save} disabled={saving}>{saving ? "در حال ذخیره..." : <><Save className="ml-2 h-4 w-4" />ذخیره</>}</Button>
      </div>
    </SettingsLayout>
  )
}
