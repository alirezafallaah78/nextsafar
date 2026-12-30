"use client"

import { useEffect, useState } from "react"
import { Bot, KeyRound, Loader2, Plus, Save, Trash2, Zap, Activity } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Panel } from "@/components/dashboard/panel"
import { SettingsLayout } from "@/components/settings/settings-layout"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"

type Key = { id: string; label: string; rpm: number; rpd: number; weight: number; enabled: boolean; api_key_masked?: string; has_key?: boolean; newKey?: string }

export default function AiSettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [enabled, setEnabled] = useState(true)
  const [keys, setKeys] = useState<Key[]>([])
  const [planChain, setPlanChain] = useState("")
  const [chatChain, setChatChain] = useState("")
  const [limits, setLimits] = useState<any>({})
  const [prompts, setPrompts] = useState<any>({})
  const [usage, setUsage] = useState<any>(null)
  const [testing, setTesting] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const [a, p, u] = await Promise.all([
        api.get("admin/settings/ai"),
        api.get("admin/settings/ai_prompts"),
        api.get("admin/settings/ai/usage").catch(() => ({ data: null })),
      ])
      const d = a.data
      setEnabled(d.enabled); setKeys(d.keys || [])
      setPlanChain((d.plan_model_chain || []).join(", "))
      setChatChain((d.chat_model_chain || []).join(", "))
      setLimits(d.limits || {}); setPrompts(p.data || {}); setUsage(u.data)
    } catch (e: any) {
      toast({ title: "خطا", description: e?.response?.data?.message || "بارگذاری ناموفق (ابتدا وارد ادمین شوید)", variant: "destructive" })
    }
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const patchKey = (id: string, patch: Partial<Key>) => setKeys((ks) => ks.map((k) => k.id === id ? { ...k, ...patch } : k))
  const addKey = () => setKeys((ks) => [...ks, { id: "k" + Date.now(), label: "کلید جدید", rpm: 12, rpd: 450, weight: 1, enabled: true, newKey: "", has_key: false }])
  const removeKey = (id: string) => setKeys((ks) => ks.filter((k) => k.id !== id))

  const saveKeys = async () => {
    setSaving(true)
    try {
      const payload = keys.map((k) => ({ id: k.id, label: k.label, rpm: Number(k.rpm), rpd: Number(k.rpd), weight: Number(k.weight), enabled: k.enabled, ...(k.newKey ? { api_key: k.newKey } : {}) }))
      await api.patch("admin/settings/ai", { enabled, keys: payload })
      toast({ title: "ذخیره شد", description: "کلیدها ذخیره شدند" }); load()
    } catch (e: any) { toast({ title: "خطا", description: e?.response?.data?.message || "ذخیره ناموفق", variant: "destructive" }) }
    setSaving(false)
  }

  const saveModels = async () => {
    setSaving(true)
    try {
      await api.patch("admin/settings/ai", {
        plan_model_chain: planChain.split(",").map((s) => s.trim()).filter(Boolean),
        chat_model_chain: chatChain.split(",").map((s) => s.trim()).filter(Boolean),
        limits,
      })
      toast({ title: "ذخیره شد", description: "مدل‌ها و محدودیت‌ها ذخیره شدند" })
    } catch (e: any) { toast({ title: "خطا", description: e?.response?.data?.message || "ناموفق", variant: "destructive" }) }
    setSaving(false)
  }

  const savePrompts = async () => {
    setSaving(true)
    try { await api.patch("admin/settings/ai_prompts", prompts); toast({ title: "ذخیره شد", description: "پرامپت‌ها ذخیره شدند" }) }
    catch (e: any) { toast({ title: "خطا", description: e?.response?.data?.message || "ناموفق", variant: "destructive" }) }
    setSaving(false)
  }

  const testKey = async (id: string) => {
    setTesting(id)
    try { const r = await api.post(`admin/settings/ai/keys/${id}/test`); toast({ title: r.data.success ? "اتصال موفق ✅" : "ناموفق ❌", description: r.data.message, variant: r.data.success ? "default" : "destructive" }) }
    catch (e: any) { toast({ title: "خطا", description: e?.response?.data?.message || "تست ناموفق", variant: "destructive" }) }
    setTesting(null)
  }

  const ta = "w-full rounded-md border border-border bg-background p-3 text-sm leading-6 focus:border-primary focus:outline-none"

  if (loading) return <SettingsLayout title="هوش مصنوعی" description="..."><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></SettingsLayout>

  return (
    <SettingsLayout title="هوش مصنوعی (Gemini)" description="استخر کلیدها، مدل‌ها، محدودیت‌ها و پرامپت‌های چت و برنامه سفر">
      <Panel title="وضعیت سرویس">
        <div className="flex items-center justify-between rounded-md border border-border bg-background p-4">
          <div className="flex items-center gap-2"><Bot className="h-5 w-5 text-primary" /><span className="text-sm font-bold">فعال‌سازی چت و برنامه سفر</span></div>
          <button onClick={() => setEnabled(!enabled)} className={`rounded-full px-4 py-1.5 text-xs font-bold ${enabled ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{enabled ? "فعال" : "غیرفعال"}</button>
        </div>
      </Panel>

      <Panel title="استخر کلیدهای Gemini" description="کلیدها از پروژه‌های جدا باشند تا سهمیه جمع شود. کلید ذخیره‌شده به‌صورت mask نمایش داده می‌شود.">
        <div className="space-y-4">
          {keys.map((k) => (
            <div key={k.id} className="rounded-md border border-border bg-background p-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1"><Label className="text-xs">برچسب</Label><Input value={k.label} onChange={(e) => patchKey(k.id, { label: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">کلید فعلی</Label><Input value={k.api_key_masked || "(تنظیم نشده)"} readOnly dir="ltr" className="font-mono text-xs" /></div>
                <div className="space-y-1 md:col-span-2"><Label className="text-xs">کلید جدید / جایگزین (خالی = حفظ کلید فعلی)</Label><Input value={k.newKey || ""} onChange={(e) => patchKey(k.id, { newKey: e.target.value })} dir="ltr" placeholder="AIza..." className="font-mono text-xs" /></div>
                <div className="space-y-1"><Label className="text-xs">RPM</Label><Input type="number" value={k.rpm} onChange={(e) => patchKey(k.id, { rpm: +e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">بودجه روزانه (RPD)</Label><Input type="number" value={k.rpd} onChange={(e) => patchKey(k.id, { rpd: +e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">وزن</Label><Input type="number" value={k.weight} onChange={(e) => patchKey(k.id, { weight: +e.target.value })} /></div>
                <div className="flex items-end gap-2">
                  <button onClick={() => patchKey(k.id, { enabled: !k.enabled })} className={`rounded-md px-3 py-2 text-xs font-bold ${k.enabled ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{k.enabled ? "فعال" : "غیرفعال"}</button>
                  <Button variant="outline" size="sm" onClick={() => testKey(k.id)} disabled={testing === k.id || !k.has_key}>{testing === k.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} تست</Button>
                  <Button variant="outline" size="sm" onClick={() => removeKey(k.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
            </div>
          ))}
          <div className="flex gap-2">
            <Button variant="outline" onClick={addKey}><Plus className="h-4 w-4" /> افزودن کلید</Button>
            <Button onClick={saveKeys} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} ذخیره کلیدها</Button>
          </div>
        </div>
      </Panel>

      <Panel title="مدل‌ها و محدودیت‌ها">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1 md:col-span-2"><Label className="text-xs">زنجیره مدل برنامه سفر (با کاما)</Label><Input value={planChain} onChange={(e) => setPlanChain(e.target.value)} dir="ltr" className="font-mono text-xs" /></div>
          <div className="space-y-1 md:col-span-2"><Label className="text-xs">زنجیره مدل چت (با کاما)</Label><Input value={chatChain} onChange={(e) => setChatChain(e.target.value)} dir="ltr" className="font-mono text-xs" /></div>
          {[["guest_chat_daily", "چت مهمان/روز"], ["user_chat_daily", "چت کاربر/روز"], ["guest_plans_daily", "برنامه مهمان/روز"], ["user_plans_daily", "برنامه کاربر/روز"]].map(([kk, lab]) => (
            <div key={kk} className="space-y-1"><Label className="text-xs">{lab}</Label><Input type="number" value={limits[kk] ?? 0} onChange={(e) => setLimits({ ...limits, [kk]: +e.target.value })} /></div>
          ))}
        </div>
        <div className="mt-4"><Button onClick={saveModels} disabled={saving}><Save className="h-4 w-4" /> ذخیره مدل‌ها</Button></div>
      </Panel>

      <Panel title="مصرف امروز (بر اساس نیمه‌شب Pacific)">
        {!usage ? <p className="text-sm text-muted-foreground">داده‌ای نیست</p> : (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground" dir="ltr">{usage.pacific_day}</p>
            {(usage.keys || []).map((k: any) => (
              <div key={k.id} className="flex items-center justify-between rounded-md border border-border bg-background p-3 text-sm">
                <span className="font-bold">{k.label}</span>
                <span className="flex items-center gap-2 text-xs"><Activity className="h-4 w-4 text-primary" />{k.total_today}/{k.total_cap}{k.cooldown_sec > 0 && <Badge variant="secondary">cooldown {k.cooldown_sec}s</Badge>}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="پرامپت‌ها و شخصی‌سازی" description="متغیرها مثل {{destination}} {{days}} {{site_data}} حفظ شوند">
        <div className="space-y-4">
          {[["plan", "پرامپت برنامه سفر"], ["answer", "پرامپت پاسخ چت"], ["intent", "تشخیص نیت"], ["entity_description", "توصیف مکان"], ["refusal_text", "متن رد موضوع نامرتبط"]].map(([kk, lab]) => (
            <div key={kk} className="space-y-1"><Label className="text-xs font-bold">{lab}</Label><textarea className={ta} rows={kk === "plan" ? 8 : 4} value={prompts[kk] || ""} onChange={(e) => setPrompts({ ...prompts, [kk]: e.target.value })} /></div>
          ))}
          <Button onClick={savePrompts} disabled={saving}><Save className="h-4 w-4" /> ذخیره پرامپت‌ها</Button>
        </div>
      </Panel>
    </SettingsLayout>
  )
}
