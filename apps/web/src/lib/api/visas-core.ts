import "server-only";
const BACKEND = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
export interface CoreVisaVariant { id: string; type: string; duration: string | null; person: string | null; price: number | null; currency: string; priceToman: number | null; priceDisplay: number | null; }
export interface CoreVisa { id: string; slug: string; title: string; basePrice: number | null; basePriceToman: number | null; basePriceDisplay: number | null; display_unit: 'rial'|'toman'; display_label: string; currency: string; issueTime: string | null; expiryTime: string | null; variants: CoreVisaVariant[]; }
export async function getCoreVisa(slug: string): Promise<CoreVisa | null> {
  try {
    const res = await fetch(`${BACKEND}/visa/public/${encodeURIComponent(slug)}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const j = await res.json();
    return j?.success ? (j.data as CoreVisa) : null;
  } catch { return null; }
}
