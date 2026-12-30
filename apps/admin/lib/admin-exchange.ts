import api from "./api"

export interface ProviderCfg { base_url: string; api_key_masked?: string; has_key?: boolean }
export interface ExchangeSettings {
  provider: string; fallback_provider: string; enabled: boolean
  refresh_minutes: number; margin_percent: number; stale_minutes: number
  unit_divisors: Record<string, number>
  failover: { enabled: boolean; cooldown_minutes: number; max_primary_failures: number }
  providers: Record<string, ProviderCfg>
}
export interface ExchangeStatus {
  primary: string; fallback: string | null; failover_enabled: boolean
  active_provider: string | null; primary_fail_count: number
  cooldown_until: string | null; cooldown_remaining_minutes: number
  providers: Record<string, { has_key: boolean; last_success_at: string | null; last_error: string | null; last_error_at: string | null }>
}
export interface CurrencyRateRow {
  id: string; code: string; nameFa: string; symbol: string
  priceRial: number; changePercent: number | null
  providerDate: string | null; providerTime: string | null
  providerUpdatedAt: string | null; fetchedAt: string | null
  source: string; isManual: boolean; isEnabled: boolean; sortOrder: number; updatedAt: string
}
export interface ExchangeSyncLogRow { id: string; provider: string; status: string; itemsCount: number; durationMs: number; error: string | null; createdAt: string }
export interface ProviderInfo { code: string; label: string; default_base_url: string }

export const getExchangeSettings = () => api.get<ExchangeSettings>("admin/exchange/settings").then(r => r.data)
export const saveExchangeSettings = (patch: Record<string, unknown>) => api.patch("admin/exchange/settings", patch).then(r => r.data)
export const testExchangeKey = (payload: { provider?: string; api_key?: string; base_url?: string }) => api.post("admin/exchange/test", payload).then(r => r.data as { success: boolean; message: string })
export const getExchangeRates = () => api.get<{ rates: CurrencyRateRow[]; last_sync: ExchangeSyncLogRow | null }>("admin/exchange/rates").then(r => r.data)
export const getExchangeStatus = () => api.get<ExchangeStatus>("admin/exchange/status").then(r => r.data)
export const refreshExchangeRates = () => api.post("admin/exchange/refresh").then(r => r.data as { success: boolean; provider: string; fallback_used: boolean; items_count: number })
export const patchExchangeRate = (code: string, patch: Record<string, unknown>) => api.patch(`admin/exchange/rates/${code}`, patch).then(r => r.data)
export const clearManualRate = (code: string) => api.delete(`admin/exchange/rates/${code}/manual`).then(r => r.data)
export const getExchangeLogs = () => api.get<{ logs: ExchangeSyncLogRow[] }>("admin/exchange/logs").then(r => r.data)
export const getExchangeProviders = () => api.get<{ providers: ProviderInfo[] }>("admin/exchange/providers").then(r => r.data)
