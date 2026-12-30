"use client";
import { useEffect, useState } from "react";
import { toDisplay, toToman, type ExchangeRatesPayload } from "@/lib/exchange";
let cache: { ts: number; data: ExchangeRatesPayload } | null = null;
let inflight: Promise<ExchangeRatesPayload | null> | null = null;
const TTL = 5 * 60_000;
async function load(): Promise<ExchangeRatesPayload | null> {
  if (cache && Date.now() - cache.ts < TTL) return cache.data;
  if (!inflight) {
    inflight = fetch("/api/core/exchange/rates").then((r) => (r.ok ? r.json() : null))
      .then((j) => { const d = j?.success ? (j.data as ExchangeRatesPayload) : null; if (d) cache = { ts: Date.now(), data: d }; return d; })
      .catch(() => null).finally(() => { inflight = null; });
  }
  return inflight;
}
export function useExchangeRates() {
  const [data, setData] = useState<ExchangeRatesPayload | null>(cache?.data ?? null);
  useEffect(() => { let a = true; const run = () => load().then((d) => { if (a && d) setData(d); }); run(); const t = setInterval(run, TTL); return () => { a = false; clearInterval(t); }; }, []);
  return {
    rates: data?.rates ?? [], updatedAt: data?.updated_at ?? null, loading: !data,
    displayUnit: data?.display_unit ?? "rial", displayLabel: data?.display_label ?? "ریال",
    toDisplay: (amount: number, currency?: string | null) => toDisplay(amount, currency, data),
    toToman: (amount: number, currency?: string | null) => toToman(amount, currency, data),
  };
}
