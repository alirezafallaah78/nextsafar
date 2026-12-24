import type { ExchangeProviderAdapter, ProviderRateItem } from './types';

/* مستندات: navasan.tech/webserviceguide — خروجی: { usd: {value, change, timestamp, date}, ... } */
export const navasanAdapter: ExchangeProviderAdapter = {
  code: 'navasan',
  label: 'Navasan.tech (نوسان)',
  defaultBaseUrl: 'http://api.navasan.tech/latest/',
  buildRequest: (base, key) => ({ url: `${base}${base.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(key)}` }),
  parse: (raw) => {
    if (!raw || typeof raw !== 'object') throw new Error('پاسخ نامعتبر پروایدر');
    const out: ProviderRateItem[] = [];
    const seen = new Set<string>();
    for (const [k, v] of Object.entries<any>(raw)) {
      if (!v || typeof v !== 'object') continue;
      const value = Number(v.value);
      if (!Number.isFinite(value) || value <= 0) continue;
      const symbol = k.toUpperCase();
      const change = Number(v.change);
      const prev = value - (Number.isFinite(change) ? change : 0);
      const changePercent = Number.isFinite(change) && prev > 0 ? +((change / prev) * 100).toFixed(2) : null;
      const [d, t] = String(v.date || '').split(' ');
      out.push({ symbol, name: null, priceToman: value, changePercent, timeUnix: Number(v.timestamp) || null, date: d || null, time: t || null });
      seen.add(symbol);
    }
    if (!out.length) throw new Error(raw.message ? String(raw.message) : 'پاسخ پروایدر فاقد نرخ است');
    for (const item of [...out]) {
      if (item.symbol.endsWith('_SELL')) {
        const baseCode = item.symbol.replace(/_SELL$/, '');
        if (!seen.has(baseCode)) { out.push({ ...item, symbol: baseCode }); seen.add(baseCode); }
      }
    }
    return out;
  },
};
