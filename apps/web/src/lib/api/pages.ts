import { coreApiUrl } from "./core-client";

export interface CmsPage {
  title: string; content: string;
  metaTitle: string; metaDescription: string; metaKeywords: string;
}
const cache = new Map<string, { ts: number; val: CmsPage | null }>();
const TTL = 30_000;

/* آیا محتوا واقعاً چیزی دارد؟ (متن غیرخالی یا رسانه) — <br> یا <p></p> خالی حساب نمی‌شود */
export function hasRealContent(html: string): boolean {
  if (!html) return false;
  if (/<(img|iframe|table|video|audio|object|embed)\b/i.test(html)) return true;
  const text = html.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim();
  return text.length > 0;
}

/* صفحهٔ منتشرشده را برمی‌گرداند؛ content فقط وقتی پر است که واقعاً محتوا داشته باشد (وگرنه بدنه استاتیک می‌ماند) */
export async function getCmsPage(slug: string): Promise<CmsPage | null> {
  const hit = cache.get(slug);
  if (hit && Date.now() - hit.ts < TTL) return hit.val;
  try {
    const r = await fetch(coreApiUrl(`/public/pages/${slug}`), { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    const d = await r.json();
    const raw = d?.page?.content || "";
    const val = d?.ok && d.page ? {
      title: d.page.title || "", content: hasRealContent(raw) ? raw : "",
      metaTitle: d.page.metaTitle || "", metaDescription: d.page.metaDescription || "", metaKeywords: d.page.metaKeywords || "",
    } : null;
    cache.set(slug, { ts: Date.now(), val });
    return val;
  } catch { return null; }
}

export async function listCmsPages(): Promise<{ slug: string; title: string; updatedAt: string }[]> {
  try {
    const r = await fetch(coreApiUrl("/public/pages"), { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!r.ok) return [];
    const d = await r.json();
    return d?.ok && Array.isArray(d.items) ? d.items : [];
  } catch { return []; }
}
