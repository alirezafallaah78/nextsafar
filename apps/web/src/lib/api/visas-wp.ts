import { getPosts, getPostBySlug, getTerms } from "./wordpress";
import type { Visa, VisaCategory } from "@/types/visa";

const strip = (html: string) => (html ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
function embedImage(p: any): string | null {
  const m = p?._embedded?.["wp:featuredmedia"]?.[0];
  if (!m || m.media_type !== "image") return null;
  return m?.media_details?.sizes?.large?.source_url ?? m?.source_url ?? null;
}
const decSlug = (v: any): string => { const r = String(v ?? ''); try { return decodeURIComponent(r); } catch { return r; } };

function mapVisa(p: any): Visa {
  const info = p?.visa_info ?? {};
  const terms: any[] = p?._embedded?.["wp:term"]?.[0] ?? [];
  const cat = terms.find((t) => t?.taxonomy === "visa_category") ?? terms[0];
  return {
    id: p.id, slug: decSlug(p.slug),
    title: strip(p?.title?.rendered ?? ""), excerpt: strip(p?.excerpt?.rendered ?? ""),
    image: embedImage(p), banner: typeof info.banner === "string" ? info.banner : null,
    category: cat?.name ? strip(cat.name) : null, categorySlug: cat?.slug ?? null,
    date: p?.date ?? null,
    price_min: typeof info.price_min === "number" ? info.price_min : null,
    currency: info.currency ?? null, issue: info.issue ?? null, expiry: info.expiry ?? null,
    prices: Array.isArray(info.prices) ? info.prices : [],
    documents: Array.isArray(info.documents) ? info.documents : [],
    description: info.description ?? null,
    content: p?.content?.rendered ?? null,
    flag: typeof info.flag === "string" ? info.flag : null,
    countryIso: typeof info.country_iso === "string" ? info.country_iso : null,
    issueFrom: Number(info.issue_from) || 0,
    issueTo: Number(info.issue_to) || 0,
    formFile: typeof info.form_file === "string" ? info.form_file : null,
  };
}
export async function getWpVisas(): Promise<Visa[]> {
  const raw = await getPosts("visa", { per_page: 100, _embed: true }).catch(() => []);
  return (raw as any[]).map(mapVisa).filter((v) => v.title);
}
export async function getVisaBySlug(slug: string): Promise<Visa | null> {
  let dec = slug; try { dec = decodeURIComponent(slug); } catch { /* noop */ }
  const tries = Array.from(new Set([slug, dec, encodeURIComponent(dec)]));
  for (const t of tries) {
    const raw = await getPostBySlug("visa", t).catch(() => null);
    if (raw) return mapVisa(raw);
  }
  return null;
}
export async function getVisaCategories(): Promise<VisaCategory[]> {
  const raw = await getTerms("visa_category", { per_page: 100, hide_empty: false }).catch(() => []);
  return (raw as any[]).map((t) => ({ id: t.id, slug: t.slug, name: strip(t.name ?? ""), count: t.count ?? 0, parent: t.parent ?? 0 }));
}
