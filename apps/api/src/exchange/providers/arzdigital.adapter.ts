import type { ExchangeProviderAdapter, ProviderRateItem } from './types';

/* مستندات: console.arzdigital.com/docs — احراز: هدر X-API-Key — خروجی: data[slug].price_irt (تومان) */
const SLUGS: Record<string, string> = {
  USD: 'united-states-dollar', EUR: 'euro', GBP: 'pound-sterling', AED: 'united-arab-emirates-dirham',
  TRY: 'turkish-lira', RUB: 'russian-ruble', JPY: 'japanese-yen', SEK: 'swedish-krona',
  NOK: 'norwegian-krone', DKK: 'danish-krone', CHF: 'swiss-franc', IQD: 'iraqi-dinar',
  INR: 'indian-rupee', PKR: 'pakistani-rupee', SAR: 'saudi-riyal', QAR: 'qatari-rial',
  OMR: 'omani-rial', KWD: 'kuwaiti-dinar', MYR: 'malaysian-ringgit', THB: 'thai-baht',
  AZN: 'azerbaijani-manat', AMD: 'armenian-dram', GEL: 'georgian-lari', KGS: 'kyrgystani-som',
};

export const arzdigitalAdapter: ExchangeProviderAdapter = {
  code: 'arzdigital',
  label: 'ArzDigital.com (ارزدیجیتال)',
  defaultBaseUrl: 'https://api.arzdigital.com/v1/prices',
  buildRequest: (base, key, catalog) => {
    const slugs = catalog.map((c) => SLUGS[c.code]).filter(Boolean).join(',');
    const url = `${base}${base.includes('?') ? '&' : '?'}slugs=${encodeURIComponent(slugs)}`;
    return { url, headers: { 'X-API-Key': key } };
  },
  parse: (raw) => {
    if (!raw || typeof raw !== 'object') throw new Error('پاسخ نامعتبر پروایدر');
    const data = raw.data;
    if (!data || typeof data !== 'object') throw new Error(raw?.error?.message || raw?.message || 'پاسخ پروایدر فاقد داده است');
    const out: ProviderRateItem[] = [];
    for (const v of Object.values<any>(data)) {
      const price = Number(v?.price_irt);
      if (!Number.isFinite(price) || price <= 0) continue;
      const ts = v?.updated_at ? Date.parse(String(v.updated_at)) : NaN;
      out.push({
        symbol: String(v.symbol || '').toUpperCase(),
        name: v.display_name || v.name || null,
        priceToman: price,
        changePercent: Number.isFinite(Number(v.change_irt_24h)) ? Number(v.change_irt_24h) : null,
        timeUnix: Number.isFinite(ts) ? Math.floor(ts / 1000) : null,
        date: null, time: null,
      });
    }
    if (!out.length) throw new Error('پاسخ پروایدر فاقد نرخ است');
    return out;
  },
};
