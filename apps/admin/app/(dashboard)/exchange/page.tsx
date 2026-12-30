"use client"

import { useCallback, useEffect, useState } from "react"
import { format } from "date-fns-jalali"
import { AlertTriangle, Coins, FlaskConical, KeyRound, Loader2, Pencil, RefreshCw, Save, ShieldCheck, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Panel } from "@/components/dashboard/panel"
import { useToast } from "@/hooks/use-toast"
import {
  clearManualRate, getExchangeLogs, getExchangeProviders, getExchangeRates, getExchangeSettings,
  getExchangeStatus, patchExchangeRate, refreshExchangeRates, saveExchangeSettings, testExchangeKey,
  type CurrencyRateRow, type ExchangeStatus, type ExchangeSyncLogRow, type ProviderInfo,
} from "@/lib/admin-exchange"

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n))
const jalali = (iso?: string | null) => { if (!iso) return "—"; try { return format(new Date(iso), "yyyy/MM/dd HH:mm") } catch { return "—" } }

export default function ExchangePage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [testing, setTesting] = useState<string | null>(null)
  const [providers, setProviders] = useState<ProviderInfo[]>([])
  const [status, setStatus] = useState<ExchangeStatus | null>(null)
  const [form, setForm] = useState<any>(null)
  const [divisorsText, setDivisorsText] = useState("{}")
  const [rates, setRates] = useState<CurrencyRateRow[]>([])
  const [lastSync, setLastSync] = useState<ExchangeSyncLogRow | null>(null)
  const [logs, setLogs] = useState<ExchangeSyncLogRow[]>([])
  const [manualCode, setManualCode] = useState<string | null>(null)
  const [manualValue, setManualValue] = useState("")

  const loadRates = useCallback(async () => {
    try { const r = await getExchangeRates(); setRates(r.rates); setLastSync(r.last_sync) } catch {}
    try { setStatus(await getExchangeStatus()) } catch {}
  }, [])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const list = await getExchangeProviders(); setProviders(list.providers)
      const s: any = await getExchangeSettings()
      const provs: any = {}
      for (const p of list.providers) provs[p.code] = { base_url: s.providers?.[p.code]?.base_url || p.default_base_url, api_key: "", has_key: !!s.providers?.[p.code]?.has_key, api_key_masked: s.providers?.[p.code]?.api_key_masked || "" }
      setForm({ ...s, providers: provs })
      setDivisorsText(JSON.stringify(s.unit_divisors ?? {}, null, 2))
      const l = await getExchangeLogs(); setLogs(l.logs)
      await loadRates()
    } catch (e: any) { toast({ title: "خطا", description: e?.response?.data?.message || "بارگذاری ناموفق", variant: "destructive" }) }
    setLoading(false)
  }, [])

  useEffect(() => { loadAll() }, [loadAll])
  useEffect(() => { const t = setInterval(loadRates, 60_000); return () => clearInterval(t) }, [loadRates])

  const update = (patch: any) => setForm((f: any) => ({ ...f, ...patch }))
  const updateProv = (code: string, patch: any) => setForm((f: any) => ({ ...f, providers: { ...f.providers, [code]: { ...f.providers[code], ...patch } } }))
  const err = (e: any) => e?.response?.data?.message || e?.message || "ناموفق"

  const save = async () => {
    setSaving(true)
    try {
      let divisors: any = {}
      try { divisors = JSON.parse(divisorsText || "{}") } catch { throw new Error("JSON ضرایب واحد نامعتبر است") }
      const provs: any = {}
      for (const p of providers) {
        const cur = form.providers[p.code]
        provs[p.code] = { base_url: cur.base_url, ...(String(cur.api_key || "").trim() ? { api_key: String(cur.api_key).trim() } : {}) }
      }
      const payload = {
        provider: form.provider, fallback_provider: form.fallback_provider, enabled: !!form.enabled,
        refresh_minutes: Number(form.refresh_minutes) || 10, margin_percent: Number(form.margin_percent) || 0,
        stale_minutes: Number(form.stale_minutes) || 180, unit_divisors: divisors,
        failover: { enabled: !!form.failover?.enabled, cooldown_minutes: Number(form.failover?.cooldown_minutes) || 30, max_primary_failures: Number(form.failover?.max_primary_failures) || 2 },
        providers: provs,
      }
      const s: any = await saveExchangeSettings(payload)
      const np: any = {}
      for (const p of providers) np[p.code] = { base_url: s.providers?.[p.code]?.base_url || p.default_base_url, api_key: "", has_key: !!s.providers?.[p.code]?.has_key, api_key_masked: s.providers?.[p.code]?.api_key_masked || "" }
      setForm({ ...s, providers: np })
      toast({ title: "ذخیره شد ✅", description: "تنظیمات صرافی ذخیره شد" })
      await loadRates()
    } catch (e: any) { toast({ title: "خطا", description: err(e), variant: "destructive" }) }
    setSaving(false)
  }

  const test = async (code: string) => {
    setTesting(code)
    try {
      const r = await testExchangeKey({ provider: code, api_key: String(form.providers[code].api_key || "").trim() || undefined, base_url: form.providers[code].base_url })
      toast({ title: r.success ? "اتصال موفق ✅" : "اتصال ناموفق ❌", description: r.message, variant: r.success ? "default" : "destructive" })
    } catch (e: any) { toast({ title: "خطا", description: err(e), variant: "destructive" }) }
    setTesting(null)
  }

  const refresh = async () => {
    setRefreshing(true)
    try {
      const r = await refreshExchangeRates()
      toast({ title: "بروزرسانی شد ✅", description: `${fa(r.items_count)} ارز از ${r.provider}${r.fallback_used ? " (پروایدر پشتیبان)" : ""}` })
      await loadRates()
      const l = await getExchangeLogs(); setLogs(l.logs)
    } catch (e: any) { toast({ title: "خطا", description: err(e), variant: "destructive" }); await loadRates() }
    setRefreshing(false)
  }

  const saveManual = async (code: string) => {
    try { await patchExchangeRate(code, { manual_rial: Number(manualValue) }); toast({ title: "نرخ دستی ثبت شد", description: code }); setManualCode(null); setManualValue(""); await loadRates() }
    catch (e: any) { toast({ title: "خطا", description: err(e), variant: "destructive" }) }
  }
  const removeManual = async (code: string) => {
    try { await clearManualRate(code); toast({ title: "نرخ دستی حذف شد" }); await loadRates() }
    catch (e: any) { toast({ title: "خطا", description: err(e), variant: "destructive" }) }
  }
  const toggle = async (r: CurrencyRateRow) => {
    try { await patchExchangeRate(r.code, { is_enabled: !r.isEnabled }); await loadRates() }
    catch (e: any) { toast({ title: "خطا", description: err(e), variant: "destructive" }) }
  }
  const isStale = (r: CurrencyRateRow) => r.fetchedAt && Date.now() - new Date(r.fetchedAt).getTime() > (Number(form?.stale_minutes) || 180) * 60_000
  const labelOf = (code?: string | null) => providers.find((p) => p.code === code)?.label || code || "—"

  if (loading || !form) return <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground"><Coins className="h-6 w-6 text-primary" /> صرافی</h1>
        <p className="mt-1 text-sm text-muted-foreground">نرخ لحظه‌ای ارز با failover خودکار — محاسبه ریالی ویزا و نمایش نرخ در اخبار از همین بخش تأمین می‌شود</p>
      </div>

      {status && (
        <div className="rounded-lg border border-border bg-accent/30 p-4">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="flex items-center gap-1.5 font-bold"><ShieldCheck className="h-4 w-4 text-primary" /> وضعیت سامانه:</span>
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-[12px] font-bold text-emerald-600">پروایدر فعال: {labelOf(status.active_provider)}</span>
            {status.cooldown_remaining_minutes > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-3 py-1 text-[12px] font-bold text-amber-600">
                <AlertTriangle className="h-3.5 w-3.5" /> {labelOf(status.primary)} موقتاً کنار گذاشته شد — تلاش مجدد تا {fa(status.cooldown_remaining_minutes)} دقیقه دیگر
              </span>
            )}
            <span className="text-[12px] text-muted-foreground">خطاهای پیاپی پروایدر اصلی: {fa(status.primary_fail_count)}</span>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {Object.entries(status.providers).map(([code, p]) => (
              <div key={code} className="rounded-md border border-border/60 bg-background px-3 py-2 text-[12px]">
                <div className="font-bold">{labelOf(code)} {!p.has_key && <span className="text-amber-600">(بدون کلید)</span>}</div>
                <div className="text-muted-foreground">آخرین موفقیت: {jalali(p.last_success_at)}</div>
                {p.last_error && <div className="mt-0.5 text-red-600" dir="ltr">آخرین خطا: {p.last_error}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      <Panel title="پروایدرها و کلیدها" description="کلیدها رمزنگاری‌شده ذخیره می‌شوند و هرگز به کلاینت ارسال نمی‌شوند" icon={KeyRound}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs">پروایدر اصلی</Label>
            <select value={form.provider} onChange={(e) => update({ provider: e.target.value })} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              {providers.map((p) => (<option key={p.code} value={p.code}>{p.label}</option>))}
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">پروایدر پشتیبان (failover خودکار)</Label>
            <select value={form.fallback_provider || ""} onChange={(e) => update({ fallback_provider: e.target.value })} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="">بدون پشتیبان</option>
              {providers.filter((p) => p.code !== form.provider).map((p) => (<option key={p.code} value={p.code}>{p.label}</option>))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {providers.map((p) => (
            <div key={p.code} className="space-y-2 rounded-lg border border-border p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">{p.label}</span>
                {form.providers[p.code]?.has_key
                  ? <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-600">کلید ذخیره شده</span>
                  : <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-bold text-amber-600">بدون کلید</span>}
              </div>
              <div className="space-y-1">
                <Label className="text-xs">کلید API</Label>
                <Input value={form.providers[p.code]?.api_key || ""} onChange={(e) => updateProv(p.code, { api_key: e.target.value })}
                  placeholder={form.providers[p.code]?.has_key ? `ذخیره‌شده: ${form.providers[p.code]?.api_key_masked}` : "کلید را وارد کنید"} dir="ltr" className="font-mono text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">آدرس وب‌سرویس</Label>
                <Input value={form.providers[p.code]?.base_url || ""} onChange={(e) => updateProv(p.code, { base_url: e.target.value })} dir="ltr" className="font-mono text-xs" />
              </div>
              <Button size="sm" variant="outline" onClick={() => test(p.code)} disabled={testing === p.code}>
                {testing === p.code ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />} تست اتصال
              </Button>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="space-y-1"><Label className="text-xs">بروزرسانی خودکار (دقیقه)</Label><Input type="number" min={1} value={form.refresh_minutes} onChange={(e) => update({ refresh_minutes: +e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">حاشیه تبدیل ویزا (٪)</Label><Input type="number" min={0} step="0.5" value={form.margin_percent} onChange={(e) => update({ margin_percent: +e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">آستانه کهنگی نرخ (دقیقه)</Label><Input type="number" min={10} value={form.stale_minutes} onChange={(e) => update({ stale_minutes: +e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">حداکثر خطای پیاپی اصلی قبل از cooldown</Label><Input type="number" min={1} value={form.failover?.max_primary_failures ?? 2} onChange={(e) => update({ failover: { ...form.failover, max_primary_failures: +e.target.value } })} /></div>
          <div className="space-y-1"><Label className="text-xs">مدت cooldown پروایدر اصلی (دقیقه)</Label><Input type="number" min={1} value={form.failover?.cooldown_minutes ?? 30} onChange={(e) => update({ failover: { ...form.failover, cooldown_minutes: +e.target.value } })} /></div>
          <div className="space-y-1"><Label className="text-xs">ضرایب واحد (JSON)</Label>
            <textarea value={divisorsText} onChange={(e) => setDivisorsText(e.target.value)} dir="ltr" rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-5">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={!!form.enabled} onChange={(e) => update({ enabled: e.target.checked })} className="h-4 w-4 accent-primary" /> بروزرسانی خودکار فعال</label>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={!!form.failover?.enabled} onChange={(e) => update({ failover: { ...form.failover, enabled: e.target.checked } })} className="h-4 w-4 accent-primary" /> failover خودکار فعال</label>
        </div>
        <div className="mt-4"><Button onClick={save} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} ذخیره تنظیمات</Button></div>
      </Panel>

      <Panel title="لیست نرخ ارزها" icon={Coins}
        description={lastSync ? `آخرین همگام‌سازی: ${jalali(lastSync.createdAt)} — ${lastSync.provider} — ${lastSync.status === "SUCCESS" ? `موفق (${fa(lastSync.itemsCount)} ارز)` : `ناموفق: ${lastSync.error || ""}`}` : "هنوز همگام‌سازی نشده"}
        action={<Button size="sm" onClick={refresh} disabled={refreshing}>{refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} بروزرسانی الآن</Button>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-right text-xs text-muted-foreground">
                <th className="p-2.5">ارز</th><th className="p-2.5">قیمت (ریال)</th><th className="p-2.5">تومان</th>
                <th className="p-2.5">تغییر</th><th className="p-2.5">منبع</th><th className="p-2.5">آخرین بروزرسانی</th>
                <th className="p-2.5">وضعیت</th><th className="p-2.5">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {rates.map((r) => (
                <tr key={r.code} className="border-b border-border/60">
                  <td className="p-2.5"><div className="font-bold">{r.nameFa}</div><div className="text-[11px] text-muted-foreground" dir="ltr">{r.code}</div></td>
                  <td className="p-2.5 font-bold tabular-nums">{r.priceRial > 0 ? fa(r.priceRial) : "—"}</td>
                  <td className="p-2.5 tabular-nums text-muted-foreground">{r.priceRial > 0 ? fa(r.priceRial / 10) : "—"}</td>
                  <td className="p-2.5 tabular-nums" dir="ltr">{r.changePercent != null ? `${r.changePercent > 0 ? "+" : ""}${r.changePercent}%` : "—"}</td>
                  <td className="p-2.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r.isManual ? "bg-amber-500/10 text-amber-600" : "bg-primary/10 text-primary"}`}>{r.isManual ? "دستی" : r.source}</span></td>
                  <td className="p-2.5 text-[12px] tabular-nums">{r.providerDate && r.providerTime ? <span dir="ltr">{r.providerDate} {r.providerTime}</span> : jalali(r.providerUpdatedAt || r.fetchedAt)}</td>
                  <td className="p-2.5">
                    <button onClick={() => toggle(r)} className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r.isEnabled ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"}`}>{r.isEnabled ? "فعال" : "غیرفعال"}</button>
                    {isStale(r) && <span className="ms-1 rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-bold text-red-600">کهنه</span>}
                  </td>
                  <td className="p-2.5">
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" className="h-8 w-8" title="نرخ دستی" onClick={() => { setManualCode(r.code); setManualValue(r.priceRial ? String(r.priceRial) : "") }}><Pencil className="h-4 w-4" /></Button>
                      {r.isManual && <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" title="حذف نرخ دستی" onClick={() => removeManual(r.code)}><Trash2 className="h-4 w-4" /></Button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {manualCode && (
          <div className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-border bg-accent/40 p-4">
            <div className="space-y-1">
              <Label className="text-xs">نرخ دستی {manualCode} — به ریال (۱ واحد ارز)</Label>
              <Input value={manualValue} onChange={(e) => setManualValue(e.target.value)} dir="ltr" type="number" className="w-56 font-mono" />
            </div>
            <Button size="sm" onClick={() => saveManual(manualCode)}><Save className="h-4 w-4" /> ثبت نرخ دستی</Button>
            <Button size="sm" variant="ghost" onClick={() => setManualCode(null)}>انصراف</Button>
          </div>
        )}
      </Panel>

      <Panel title="لاگ همگام‌سازی" description="۳۰ تلاش آخر (شامل failover)">
        <div className="space-y-1.5">
          {logs.length === 0 && <p className="text-sm text-muted-foreground">لاگی ثبت نشده است.</p>}
          {logs.slice(0, 12).map((l) => (
            <div key={l.id} className="flex flex-wrap items-center gap-2 rounded-md border border-border/60 px-3 py-2 text-[12px]">
              <span className={`rounded-full px-2 py-0.5 font-bold ${l.status === "SUCCESS" ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-600"}`}>{l.status}</span>
              <span className="font-bold">{l.provider}</span>
              <span className="tabular-nums">{jalali(l.createdAt)}</span>
              <span className="text-muted-foreground">{fa(l.itemsCount)} ارز • {fa(l.durationMs)}ms</span>
              {l.error && <span className="text-red-600" dir="ltr">{l.error}</span>}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}
