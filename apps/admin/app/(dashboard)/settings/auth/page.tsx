"use client"

import { useEffect, useState } from "react"
import { Loader2, Save, ShieldCheck, ToggleLeft, ToggleRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Panel } from "@/components/dashboard/panel"
import { SettingsLayout } from "@/components/settings/settings-layout"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"

export default function AuthSettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<any>({ google: {}, otp: {}, session_days: 30 })

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("admin/settings/auth")
      setForm({ ...data, google: { ...data.google, client_secret: "" } })
    } catch (e: any) {
      toast({ title: "خطا", description: e?.response?.data?.message || "بارگذاری ناموفق", variant: "destructive" })
    }
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const up = (patch: any) => setForm((f: any) => ({ ...f, ...patch }))
  const upG = (patch: any) => setForm((f: any) => ({ ...f, google: { ...f.google, ...patch } }))
  const upO = (patch: any) => setForm((f: any) => ({ ...f, otp: { ...f.otp, ...patch } }))

  const save = async () => {
    setSaving(true)
    try {
      await api.patch("admin/settings/auth", {
        google: { enabled: form.google.enabled, client_id: form.google.client_id || "", ...(form.google.client_secret ? { client_secret: form.google.client_secret } : {}) },
        otp: { ttl_seconds: Number(form.otp.ttl_seconds) || 120, resend_seconds: Number(form.otp.resend_seconds) || 60, max_attempts: Number(form.otp.max_attempts) || 5, length: Number(form.otp.length) || 6 },
        session_days: Number(form.session_days) || 30,
      })
      toast({ title: "ذخیره شد", description: "تنظیمات احراز هویت ذخیره شد" }); load()
    } catch (e: any) {
      toast({ title: "خطا", description: e?.response?.data?.message || "ذخیره ناموفق", variant: "destructive" })
    }
    setSaving(false)
  }

  if (loading) return <SettingsLayout title="ورود و احراز هویت" description="..."><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></SettingsLayout>

  return (
    <SettingsLayout title="ورود و احراز هویت" description="ورود با گوگل، کد یک‌بارمصرف پیامکی و مدت نشست کاربران">
      <Panel title="ورود با گوگل">
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-md border border-border bg-background p-4">
            <div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /><p className="text-sm font-bold">فعال‌سازی ورود با گوگل</p></div>
            <button type="button" onClick={() => upG({ enabled: !form.google.enabled })} className="text-muted-foreground hover:text-primary">
              {form.google.enabled ? <ToggleRight className="h-8 w-8 text-primary" /> : <ToggleLeft className="h-8 w-8" />}
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label className="text-xs font-bold text-muted-foreground">Google Client ID</Label>
              <Input dir="ltr" value={form.google.client_id || ""} onChange={(e) => upG({ client_id: e.target.value })} placeholder="xxxx.apps.googleusercontent.com" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label className="text-xs font-bold text-muted-foreground">Google Client Secret</Label>
              <Input type="password" dir="ltr" value={form.google.client_secret || ""} onChange={(e) => upG({ client_secret: e.target.value })} placeholder={form.google.has_secret ? "برای تغییر، سکرت جدید وارد کنید" : "GOCSPX-…"} />
              {form.google.has_secret ? (
                <p className="flex items-center gap-1.5 text-xs font-bold text-success">
                  <ShieldCheck className="h-4 w-4" />
                  ذخیره شده و فعال است: <span dir="ltr" className="font-mono">{form.google.client_secret_masked}</span>
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">هنوز سکرتی ذخیره نشده است.</p>
              )}
            </div>
            <p className="md:col-span-2 text-xs text-muted-foreground">
              در Google Cloud Console یک OAuth Client (Web) بسازید و Authorized redirect URI را برابر
              {" "}<code dir="ltr" className="rounded bg-muted px-1">{"{NEXT_PUBLIC_FRONTEND_URL}"}/api/auth/google/callback</code>{" "}قرار دهید.
            </p>
          </div>
        </div>
      </Panel>

      <Panel title="کد یک‌بارمصرف (OTP)">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">طول کد</Label><Input type="number" dir="ltr" value={form.otp.length ?? 6} onChange={(e) => upO({ length: e.target.value })} /></div>
          <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">اعتبار کد (ثانیه)</Label><Input type="number" dir="ltr" value={form.otp.ttl_seconds ?? 120} onChange={(e) => upO({ ttl_seconds: e.target.value })} /></div>
          <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">فاصله ارسال مجدد (ثانیه)</Label><Input type="number" dir="ltr" value={form.otp.resend_seconds ?? 60} onChange={(e) => upO({ resend_seconds: e.target.value })} /></div>
          <div className="space-y-2"><Label className="text-xs font-bold text-muted-foreground">حداکثر تلاش اشتباه</Label><Input type="number" dir="ltr" value={form.otp.max_attempts ?? 5} onChange={(e) => upO({ max_attempts: e.target.value })} /></div>
        </div>
      </Panel>

      <Panel title="نشست کاربران">
        <div className="space-y-2">
          <Label className="text-xs font-bold text-muted-foreground">مدت اعتبار نشست (روز)</Label>
          <Input type="number" dir="ltr" className="max-w-xs" value={form.session_days ?? 30} onChange={(e) => up({ session_days: e.target.value })} />
        </div>
      </Panel>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving}>{saving ? "در حال ذخیره..." : <><Save className="ml-2 h-4 w-4" />ذخیره</>}</Button>
      </div>
    </SettingsLayout>
  )
}
