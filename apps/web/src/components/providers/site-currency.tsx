"use client";
import { useEffect, useState } from "react";
import { normalizeUnit, unitLabel, type MoneyUnit } from "@/lib/money";
let cache: { ts: number; unit: MoneyUnit } | null = null;
let inflight: Promise<MoneyUnit> | null = null;
const TTL = 5 * 60_000;
async function load(): Promise<MoneyUnit> {
  if (cache && Date.now() - cache.ts < TTL) return cache.unit;
  if (!inflight) {
    inflight = fetch("/api/core/public/site-config").then((r) => (r.ok ? r.json() : null))
      .then((j) => { const u = normalizeUnit(j?.site?.currency); cache = { ts: Date.now(), unit: u }; return u; })
      .catch(() => "rial" as MoneyUnit).finally(() => { inflight = null; });
  }
  return inflight;
}
export function useSiteCurrency() {
  const [unit, setUnit] = useState<MoneyUnit>(cache?.unit ?? "rial");
  useEffect(() => { let a = true; const run = () => load().then((u) => { if (a) setUnit(u); }); run(); const t = setInterval(run, TTL); return () => { a = false; clearInterval(t); }; }, []);
  return { unit, label: unitLabel(unit) };
}
