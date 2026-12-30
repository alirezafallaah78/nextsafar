import type { ExchangeProviderAdapter } from './types';
import { navasanAdapter } from './navasan.adapter';
import { arzdigitalAdapter } from './arzdigital.adapter';

/* ═══ رجیستری پروایدرها — افزودن سایت جدید فقط اینجاست ═══ */
export const PROVIDERS: Record<string, ExchangeProviderAdapter> = {
  [navasanAdapter.code]: navasanAdapter,
  [arzdigitalAdapter.code]: arzdigitalAdapter,
};

export function getProvider(code?: string): ExchangeProviderAdapter {
  return PROVIDERS[String(code || 'navasan')] || PROVIDERS.navasan;
}

export const PROVIDER_LIST = Object.values(PROVIDERS).map((p) => ({
  code: p.code, label: p.label, default_base_url: p.defaultBaseUrl,
}));
