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

export default function EmailSettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testTo, setTestTo] = useState("")
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [form, setForm] = useState<any>({ provider: "smtp", enabled: true, encryption: "tls", port: 587, mailgun: {}, sendgrid: {} })

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("admin/settings/email")
      setForm({ ...data, password: "", mailgun: { ...data.mailgun, api_key: "" }, sendgrid: { ...data.sendgrid, api_key: "" } })
    } catch (e: any) {
      toast({ title: "خطا", description: e?.response?.data?.message || "بارگذاری ناموفق", variant: "destructive" })
    }
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const up = (patch: any) => setForm((f: any) => ({ ...f, ...patch }))

  const save = async () => {
    setSaving(true)
    try {
      await api.patch("admin/settings/email", {
        provider: form.provider, enabled: form.enabled, host: form.host || "", port: Number(form.port) || 587,
        encryption: form.encryption, username: form.username || "", from_email: form.from_email || "", from_name: form.from_name || "",
        ...(form.password ? { password: form.password } : {}),
        mailgun: { domain: form.mailgun.domain || "", ...(form.mailgun.api_key ? { api_key: form.mailgun.api_key } : {}) },
        sendgrid: { ...(form.sendgrid.api_key ? { api_key: form.sendgrid.api_key } : {}) },
      })
      toast({ title: "ذخیره شد", description: "تنظیمات ایمیل ذخیره شد" }); load()
    } catch (e: any) {
      toast({ title: "خطا", description: e?.response?.data?.message || "ذخیره ناموفق", variant: "destructive" })
    }
    setSaving(false)
  }

  const test = async () => {
    setTesting(true); setTestResult(null)
    try {
      const { data } = await api.post("admin/settings/email/test", testTo ? { to: testTo } : {})
      setTestResult(data)
    } catch (e: any) {
      setTestResult({ success: false, message: e?.response?.data?.message || "تست ناموفق" })
    }
    setTesting(false)
  }

  if (loading) return <SettingsLayout title="تنظیمات ایمیل" description="..."><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></SettingsLayout>

  return (
    <SettingsLayout title="تنظیمات ایمیل" description="پیکربندی SMTP / Mailgun / SendGrid برای ارسال ایمیل">
      <Panel title="وضعیت سرویس">
        <div className="flex items-center justify-between rounded-md border border-border bg-background p-4">
          <p className="text-sm font-bold">فعال‌سازی سرویس ایمیل</p>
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
              <option value="smtp">SMTP</option>
              <option value="mailgun">Mailgun</option>
              <option value="sendgrid">SendGrid</option>
              <option value="disabled">غیرفعال</option>
            </Select>
          </div>

          {form.provider === "smtp" && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">SMTP Host</Label><Input dir="ltr" value={form.host || ""} onChange={(e) => up({ host: e.target.value })} placeholder="smtp.gmail.com" /></div>
              <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">پورت</Label><Input type="number" dir="ltr" value={form.port ?? 587} onChange={(e) => up({ port: e.target.value })} /></div>
              <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">نام کاربری</Label><Input dir="ltr" value={form.username || ""} onChange={(e) => up({ username: e.target.value })} /></div>
              <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">رمز عبور {form.has_password && <span className="text-success">(ذخیره شده: {form.password_masked})</span>}</Label><Input type="password" dir="ltr" value={form.password || ""} onChange={(e) => up({ password: e.target.value })} placeholder={form.has_password ? "برای تغییر وارد کنید" : "••••••••"} /></div>
              <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">رمزنگاری</Label><Select value={form.encryption} onChange={(e) => up({ encryption: e.target.value })}><option value="tls">TLS</option><option value="ssl">SSL</option><option value="none">بدون</option></Select></div>
              <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">ایمیل ارسال‌کننده</Label><Input dir="ltr" value={form.from_email || ""} onChange={(e) => up({ from_email: e.target.value })} /></div>
              <div className="space-y-2 md:col-span-2"><Label className="text-xs font-bold text-muted-foreground">نام ارسال‌کننده</Label><Input value={form.from_name || ""} onChange={(e) => up({ from_name: e.target.value })} /></div>
            </div>
          )}

          {form.provider === "mailgun" && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2"><Label className="text-xs font-bold text-muted-foreground">API Key {form.mailgun.has_key && <span className="text-success">({form.mailgun.api_key_masked})</span>}</Label><Input type="password" dir="ltr" value={form.mailgun.api_key || ""} onChange={(e) => up({ mailgun: { ...form.mailgun, api_key: e.target.value } })} /></div>
              <div className="space-y-2 md:col-span-2"><Label className="text-xs font-bold text-muted-foreground">Domain</Label><Input dir="ltr" value={form.mailgun.domain || ""} onChange={(e) => up({ mailgun: { ...form.mailgun, domain: e.target.value } })} /></div>
            </div>
          )}

          {form.provider === "sendgrid" && (
            <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">API Key {form.sendgrid.has_key && <span className="text-success">({form.sendgrid.api_key_masked})</span>}</Label><Input type="password" dir="ltr" value={form.sendgrid.api_key || ""} onChange={(e) => up({ sendgrid: { ...form.sendgrid, api_key: e.target.value } })} /></div>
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
          <Input dir="ltr" className="w-48" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="test@example.com (اختیاری)" />
          <Button onClick={test} disabled={testing || !form.enabled} variant="outline">{testing ? <><Loader2 className="ml-2 h-4 w-4 animate-spin" />در حال تست...</> : <><Send className="ml-2 h-4 w-4" />تست اتصال</>}</Button>
        </div>
        <Button onClick={save} disabled={saving}>{saving ? "در حال ذخیره..." : <><Save className="ml-2 h-4 w-4" />ذخیره</>}</Button>
      </div>
    </SettingsLayout>
  )
}
