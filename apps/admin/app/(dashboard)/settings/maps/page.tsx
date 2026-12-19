"use client"

import { useEffect, useMemo, useState } from "react"
import { Loader2, Map as MapIcon, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { SettingsLayout } from "@/components/settings/settings-layout"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"

const JAWG_STYLES = ["jawg-sunny", "jawg-streets", "jawg-light", "jawg-dark", "jawg-terrain", "jawg-matrix", "jawg-lagoon", "jawg-rocket"]

export default function MapsSettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<any>({ provider: "jawg", style: "jawg-sunny", access_token: "", tile_url: "", fallback_url: "", attribution: "", max_zoom: 19 })
  const [tileOk, setTileOk] = useState<boolean | null>(null)

  useEffect(() => {
    api.get("admin/settings/maps").then((r) => setForm(r.data)).catch((e) => toast({ title: "خطا", description: e?.response?.data?.message || "بارگذاری ناموفق", variant: "destructive" })).finally(() => setLoading(false))
  }, [])

  const update = (patch: any) => setForm((f: any) => ({ ...f, ...patch }))

  const previewUrl = useMemo(() => {
    return String(form.tile_url || "")
      .replace("{style}", form.style || "jawg-sunny").replace("{token}", form.access_token || "")
      .replace("{s}", "a").replace("{z}", "12").replace("{x}", "2617").replace("{y}", "1635")
  }, [form])

  const save = async () => {
    setSaving(true)
    try { await api.patch("admin/settings/maps", form); toast({ title: "ذخیره شد", description: "تنظیمات نقشه ذخیره شد" }) }
    catch (e: any) { toast({ title: "خطا", description: e?.response?.data?.message || "ناموفق", variant: "destructive" }) }
    setSaving(false)
  }

  if (loading) return <SettingsLayout title="نقشه" description="..."><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></SettingsLayout>

  return (
    <SettingsLayout title="تنظیمات نقشه" description="پروایدر کاشی، استایل و کلید — روی همه نقشه‌های سایت اعمال می‌شود">
      <Panel title="پروایدر و استایل">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1"><Label className="text-xs">پروایدر</Label>
            <Select value={form.provider} onChange={(e) => update({ provider: e.target.value })}>
              <option value="jawg">Jawg</option><option value="osm">OpenStreetMap (رایگان)</option><option value="custom">سفارشی</option>
            </Select>
          </div>
          <div className="space-y-1"><Label className="text-xs">استایل Jawg</Label>
            <Select value={form.style} onChange={(e) => update({ style: e.target.value })}>
              {JAWG_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <div className="space-y-1 md:col-span-2"><Label className="text-xs">Access Token</Label><Input value={form.access_token} onChange={(e) => update({ access_token: e.target.value })} dir="ltr" className="font-mono text-xs" /></div>
          <div className="space-y-1 md:col-span-2"><Label className="text-xs">Tile URL (با {"{style}"} {"{token}"} {"{z}"} {"{x}"} {"{y}"})</Label><Input value={form.tile_url} onChange={(e) => update({ tile_url: e.target.value })} dir="ltr" className="font-mono text-xs" /></div>
          <div className="space-y-1 md:col-span-2"><Label className="text-xs">Fallback URL</Label><Input value={form.fallback_url} onChange={(e) => update({ fallback_url: e.target.value })} dir="ltr" className="font-mono text-xs" /></div>
          <div className="space-y-1"><Label className="text-xs">Attribution</Label><Input value={form.attribution} onChange={(e) => update({ attribution: e.target.value })} dir="ltr" className="text-xs" /></div>
          <div className="space-y-1"><Label className="text-xs">حداکثر Zoom</Label><Input type="number" value={form.max_zoom} onChange={(e) => update({ max_zoom: +e.target.value })} /></div>
        </div>
        <div className="mt-4"><Button onClick={save} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} ذخیره</Button></div>
      </Panel>

      <Panel title="پیش‌نمایش زنده کاشی">
        <div className="flex items-center gap-4">
          {previewUrl ? (
            <img src={previewUrl} alt="tile preview" width={256} height={256}
              className="rounded-md border border-border"
              onLoad={() => setTileOk(true)} onError={() => setTileOk(false)} />
          ) : <p className="text-sm text-muted-foreground">Tile URL را وارد کنید</p>}
          <div className="text-sm">
            <p className="flex items-center gap-2 font-bold"><MapIcon className="h-4 w-4 text-primary" /> وضعیت کاشی</p>
            <p className="mt-1 text-xs text-muted-foreground">{tileOk === true ? "✅ کاشی با موفقیت لود شد" : tileOk === false ? "❌ لود نشد — توکن/URL را بررسی کنید" : "در حال بررسی…"}</p>
          </div>
        </div>
      </Panel>
    </SettingsLayout>
  )
}
