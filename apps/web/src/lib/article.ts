export { faNewsDate, faFullDate } from "@/lib/news";
export interface ArticleHeading { id: string; text: string; level: 2 | 3 }
export function prepareArticleHtml(html: string): { html: string; headings: ArticleHeading[] } {
  const headings: ArticleHeading[] = [];
  const seen = new Set<string>();
  const out = (html ?? "").replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi, (_m, lv, attrs, inner) => {
    const text = String(inner).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    if (!text) return _m;
    const base = text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-").slice(0, 80) || "section";
    let id = base, n = 2;
    while (seen.has(id)) id = `${base}-${n++}`;
    seen.add(id);
    headings.push({ id, text, level: Number(lv) as 2 | 3 });
    const cleaned = String(attrs || "").replace(/\s*id=(["'])[^"']*\1/i, "");
    return `<h${lv}${cleaned} id="${id}">${inner}</h${lv}>`;
  });
  return { html: out, headings };
}
