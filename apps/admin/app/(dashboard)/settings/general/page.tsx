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
import { currencyOptions, languageOptions, timezoneOptions } from "@/lib/admin-settings"

const DEFAULTS = {
  siteName: "سفر بعدی ایرانیان", siteNameEn: "Next Safar Iranian", siteUrl: "https://nextsafar.com",
  supportPhone: "", supportEmail: "", address: "", tagline: "",
  timezone: "Asia/Tehran", language: "fa", currency: "IRR",
  maintenanceMode: false, maintenanceMessage: "سایت در حال بروزرسانی است؛ به‌زودی برمی‌گردیم.",
}

export default function GeneralSettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<any>(DEFAULTS)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("admin/settings/general")
      setForm({ ...DEFAULTS, ...data })
    } catch (e: any) {
      toast({ title: "خطا", description: e?.response?.data?.message || "بارگذاری ناموفق (ابتدا وارد ادمین شوید)", variant: "destructive" })
    }
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const update = (patch: any) => setForm((f: any) => ({ ...f, ...patch }))

  const save = async () => {
    setSaving(true)
    try {
      await api.patch("admin/settings/general", {
        siteName: form.siteName, siteNameEn: form.siteNameEn, siteUrl: form.siteUrl,
        supportPhone: form.supportPhone, supportEmail: form.supportEmail, address: form.address, tagline: form.tagline,
        timezone: form.timezone, language: form.language, currency: form.currency,
        maintenanceMode: !!form.maintenanceMode, maintenanceMessage: form.maintenanceMessage,
      })
      toast({ title: "ذخیره شد", description: "تنظیمات عمومی ذخیره شد و در فرانت اعمال می‌شود" })
      load()
    } catch (e: any) {
      toast({ title: "خطا", description: e?.response?.data?.message || "ذخیره ناموفق", variant: "destructive" })
    }
    setSaving(false)
  }

  if (loading) return <SettingsLayout title="تنظیمات عمومی" description="..."><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></SettingsLayout>

  return (
    <SettingsLayout title="تنظیمات عمومی" description="اطلاعات پایه سایت — مستقیماً در هدر/فوتر فرانت نمایش داده می‌شود">
      <Panel title="اطلاعات سایت">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">نام سایت (فارسی)</Label>
            <Input value={form.siteName || ""} onChange={(e) => update({ siteName: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">نام سایت (لاتین / زیرعنوان)</Label>
            <Input value={form.siteNameEn || ""} onChange={(e) => update({ siteNameEn: e.target.value })} dir="ltr" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label className="text-xs font-bold text-muted-foreground">آدرس سایت (URL)</Label>
            <Input value={form.siteUrl || ""} onChange={(e) => update({ siteUrl: e.target.value })} dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">تلفن پشتیبانی</Label>
            <Input value={form.supportPhone || ""} onChange={(e) => update({ supportPhone: e.target.value })} dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">ایمیل پشتیبانی</Label>
            <Input value={form.supportEmail || ""} onChange={(e) => update({ supportEmail: e.target.value })} dir="ltr" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label className="text-xs font-bold text-muted-foreground">آدرس پستی</Label>
            <Input value={form.address || ""} onChange={(e) => update({ address: e.target.value })} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label className="text-xs font-bold text-muted-foreground">شعار / توضیح کوتاه (فوتر)</Label>
            <Input value={form.tagline || ""} onChange={(e) => update({ tagline: e.target.value })} />
          </div>
        </div>
      </Panel>

      <Panel title="محلی‌سازی">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">منطقه زمانی</Label>
            <Select value={form.timezone} onChange={(e) => update({ timezone: e.target.value })}>
              {timezoneOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">زبان پیش‌فرض</Label>
            <Select value={form.language} onChange={(e) => update({ language: e.target.value })}>
              {languageOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">واحد پول</Label>
            <Select value={form.currency} onChange={(e) => update({ currency: e.target.value })}>
              {currencyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </div>
        </div>
      </Panel>

      <Panel title="حالت تعمیر و نگهداری">
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-md border border-border bg-background p-4">
            <div>
              <p className="text-sm font-bold text-foreground">فعال‌سازی Maintenance Mode</p>
              <p className="mt-1 text-xs text-muted-foreground">در حالت تعمیر، همهٔ صفحات فرانت به صفحهٔ «در حال بروزرسانی» می‌روند (API و ادمین باز می‌مانند).</p>
            </div>
            <button type="button" onClick={() => update({ maintenanceMode: !form.maintenanceMode })} className="text-muted-foreground hover:text-primary">
              {form.maintenanceMode ? <ToggleRight className="h-8 w-8 text-primary" /> : <ToggleLeft className="h-8 w-8" />}
            </button>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">پیام صفحهٔ تعمیر</Label>
            <Input value={form.maintenanceMessage || ""} onChange={(e) => update({ maintenanceMessage: e.target.value })} />
          </div>
        </div>
      </Panel>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark">
          {saving ? "در حال ذخیره..." : <><Save className="ml-2 h-4 w-4" />ذخیره تنظیمات</>}
        </Button>
      </div>
    </SettingsLayout>
  )
}
