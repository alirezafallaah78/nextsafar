import { Injectable, Logger } from '@nestjs/common';

export interface WpEntity {
  id?: number;
  type: string; slug: string; title: string; url: string;
  image: string | null; stars: number; rating: number;
  lat: number | null; lng: number | null; days?: number[]; excerpt: string;
  content?: string; meta?: Record<string, any>; wpId?: number;
}

const URL_BASE: Record<string, string> = {
  hotel: '/hotels', restaurant: '/restaurants', destination: '/destinations',
  airport: '/airports', hospital: '/hospitals', tour: '/tours', travelguide: '/travelguide', visa: '/visa',
};

export function stripTags(s: string): string {
  return (s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
export function trimWords(s: string, n: number): string {
  const w = stripTags(s).split(' ');
  return w.length <= n ? w.join(' ') : w.slice(0, n).join(' ') + '…';
}
/** نرمال‌سازی فارسی + شباهت عنوان — پورت از title_similarity پلاگین */
export function titleSimilarity(a: string, b: string): number {
  const norm = (s: string) => (s || '').toLowerCase()
    .replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک').replace(/[ة]/g, 'ه')
    .replace(/[ؤ]/g, 'و').replace(/[إأآ]/g, 'ا')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const wa = norm(a).split(' ').filter(Boolean);
  const wb = norm(b).split(' ').filter(Boolean);
  if (!wa.length || !wb.length) return 0;
  const setB = new Set(wb);
  const inter = wa.filter((w) => setB.has(w)).length;
  return inter / Math.min(wa.length, wb.length);
}

@Injectable()
export class WpContentService {
  private readonly logger = new Logger(WpContentService.name);

  private base(): string {
    if (process.env.WP_REST_URL) return process.env.WP_REST_URL.replace(/\/$/, '');
    const u = (process.env.WP_API_URL || 'http://localhost:8080').replace(/\/$/, '');
    return u.endsWith('/wp-json') ? u : u + '/wp-json';
  }

  private async fetchType(type: string, qs: string): Promise<any[]> {
    const fields = 'id,slug,title,link,excerpt,content,meta,_links,_embedded';
    for (const t of [type, type + 's']) {
      try {
        const res = await fetch(`${this.base()}/wp/v2/${t}?${qs}&_embed=wp:featuredmedia&_fields=${fields}`, { signal: AbortSignal.timeout(10000) });
        if (res.status === 404) continue;
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      } catch { return []; }
    }
    return [];
  }

  private meta(m: any, key: string): any {
    const v = m?.[key];
    return Array.isArray(v) ? v[0] : v;
  }

  normalize(p: any, type: string): WpEntity {
    const m = p.meta || {};
    let lat: number | null = null, lng: number | null = null;
    const la = this.meta(m, '_geo_lat'), ln = this.meta(m, '_geo_lng');
    if (la && ln) { lat = parseFloat(la); lng = parseFloat(ln); }
    else {
      const coords = this.meta(m, '_location_coords') || this.meta(m, '_google_map_coords') || '';
      const parts = String(coords).split(',');
      if (parts.length === 2) { lat = parseFloat(parts[0]); lng = parseFloat(parts[1]); }
    }
    if (lat != null && (isNaN(lat) || isNaN(lng as number))) { lat = null; lng = null; }
    const fm = p._embedded?.['wp:featuredmedia']?.[0];
    const image = fm?.media_details?.sizes?.medium?.source_url || fm?.source_url || null;
    const rating = parseFloat(this.meta(m, '_hotel_rating') || this.meta(m, '_destination_rating') || this.meta(m, '_restaurant_rating') || this.meta(m, '_geo_rating') || 0) || 0;
    return {
      type, id: p.id, slug: p.slug, title: stripTags(p.title?.rendered || ''),
      url: `${URL_BASE[type] || ''}/${p.slug}`,
      image, stars: parseInt(this.meta(m, '_hotel_stars') || this.meta(m, '_geo_stars') || 0) || 0, rating,
      lat, lng, days: [],
      excerpt: trimWords(p.excerpt?.rendered || p.content?.rendered || '', 32),
      content: trimWords(p.content?.rendered || '', 150),
      meta: m, wpId: p.id,
    };
  }

  async searchPosts(types: string[], term: string, limit: number): Promise<WpEntity[]> {
    if (!term) return [];
    const results = await Promise.all(
      types.map(async (t) => (await this.fetchType(t, `search=${encodeURIComponent(term)}&per_page=${limit}`)).map((p) => this.normalize(p, t))),
    );
    return results.flat().slice(0, limit * types.length);
  }

  async bySlug(type: string, slug: string): Promise<WpEntity | null> {
    const arr = await this.fetchType(type, `slug=${encodeURIComponent(slug)}`);
    return arr.length ? this.normalize(arr[0], type) : null;
  }

  async cityPosts(types: string[], city: string, limit: number): Promise<WpEntity[]> {
    return this.searchPosts(types, city, limit);
  }

  /** داده غنی برای توصیف — پورت collect_entity_rich_data */
  richInfo(e: WpEntity): string {
    const m = e.meta || {};
    const g = (k: string) => this.meta(m, k) || '';
    const lines = [`نام: ${e.title}`, `نوع: ${e.type}`];
    if (g('_geo_city')) lines.push(`شهر: ${g('_geo_city')}`);
    if (g('_geo_country')) lines.push(`کشور: ${g('_geo_country')}`);
    if (g('_geo_address')) lines.push(`آدرس: ${g('_geo_address')}`);
    if (e.stars) lines.push(`ستاره: ${e.stars}`);
    if (e.rating) lines.push(`امتیاز: ${e.rating}`);
    if (g('_hotel_reviews_count')) lines.push(`تعداد نظرات: ${g('_hotel_reviews_count')}`);
    if (g('_hotel_checkin')) lines.push(`ساعت ورود: ${g('_hotel_checkin')}`);
    if (g('_hotel_checkout')) lines.push(`ساعت خروج: ${g('_hotel_checkout')}`);
    if (g('_hotel_amenities')) lines.push(`امکانات: ${g('_hotel_amenities')}`);
    if (g('_restaurant_price_level')) lines.push(`سطح قیمت: ${g('_restaurant_price_level')}`);
    if (g('_restaurant_type')) lines.push(`نوع غذا: ${g('_restaurant_type')}`);
    if (e.content) lines.push(`توضیحات سایت: ${e.content}`);
    if (e.excerpt) lines.push(`خلاصه: ${e.excerpt}`);
    return lines.join('\n');
  }
}
