import type { CurrencyDef } from '../currencies';

export interface ProviderRateItem {
  symbol: string;
  name?: string | null;
  priceToman: number;
  changePercent?: number | null;
  timeUnix?: number | null;
  date?: string | null;
  time?: string | null;
}

export interface ProviderRequest { url: string; headers?: Record<string, string> }

export interface ExchangeProviderAdapter {
  code: string;
  label: string;
  defaultBaseUrl: string;
  buildRequest(baseUrl: string, key: string, catalog: CurrencyDef[]): ProviderRequest;
  parse(raw: any): ProviderRateItem[];
}
