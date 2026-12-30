import "server-only";
import type { ExchangeRatesPayload } from "@/lib/exchange";
const BACKEND = process.env.CORE_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
export async function getExchangeRates(): Promise<ExchangeRatesPayload | null> {
  try {
    const res = await fetch(`${BACKEND}/exchange/rates`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const j = await res.json();
    return j?.success ? (j.data as ExchangeRatesPayload) : null;
  } catch { return null; }
}
