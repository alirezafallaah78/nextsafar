import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { WordpressSyncService } from './wordpress-sync.service';
import { WpWebhookDto } from './dto/wp-webhook.dto';

@Injectable()
export class WordpressAdminService {
  private readonly logger = new Logger(WordpressAdminService.name);

  constructor(
    private prisma: PrismaService,
    private sync: WordpressSyncService,
    private config: ConfigService,
  ) {}

  private wpRoot(): string {
    const base = (this.config.get<string>('WP_API_URL') || 'http://localhost:8080').replace(/\/+$/, '');
    return base.endsWith('/wp-json') ? base : `${base}/wp-json`;
  }

  private strip(html = ''): string {
    return html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* ═══ وضعیت واقعی اتصال + آمار + لاگ‌های sync ═══ */
  async getStatus() {
    const root = this.wpRoot();

    let wpReachable = false;
    try {
      const r = await fetch(`${root}/`, { signal: AbortSignal.timeout(4000) });
      wpReachable = r.ok;
    } catch { /* offline */ }

    const [total, published, lastHotel, logs] = await Promise.all([
      this.prisma.hotel.count(),
      this.prisma.hotel.count({ where: { publishStatus: 'PUBLISHED' } }),
      this.prisma.hotel.findFirst({
        orderBy: { lastSyncedAt: 'desc' },
        select: { lastSyncedAt: true },
      }),
      this.prisma.syncLog.findMany({ orderBy: { processedAt: 'desc' }, take: 20 }),
    ]);

    return {
      success: true,
      data: {
        wpApiUrl: root,
        wpReachable,
        hotels: { total, published },
        lastSyncedAt: lastHotel?.lastSyncedAt ?? null,
        logs,
      },
    };
  }

  /* ═══ لیست هتل‌ها برای پنل ادمین (از دیتابیس Core) ═══ */
  async getAdminHotels(page = 1, limit = 100, search?: string, status?: string) {
    const where: any = {};
    if (status && status !== 'all') where.publishStatus = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.hotel.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true, wpPostId: true, slug: true, name: true, nameEn: true,
          city: true, country: true, stars: true, rating: true, reviewsCount: true,
          featuredImage: true, publishStatus: true, displayStatus: true,
          lastSyncedAt: true, contentVersion: true, createdAt: true, updatedAt: true,
        },
      }),
      this.prisma.hotel.count({ where }),
    ]);

    return { success: true, data, meta: { page, per_page: limit, total, total_pages: Math.ceil(total / limit) } };
  }

  /* ═══ همگام‌سازی کامل: هتل + ویزا + کشتی/قطار (تنها نقطهٔ کنترل) ═══ */
  async syncEverything() {
    const r: any = await this.sync.syncAll();
    const sum = r?.summary ?? {};
    const processed = Number(sum.total ?? 0);
    const failed = Number(sum.failed ?? 0);
    await this.prisma.syncLog.create({
      data: { wpPostId: 0, eventType: 'MANUAL_SYNC_ALL', status: failed ? 'PARTIAL' : 'SUCCESS',
              errorMessage: failed ? `${failed} مورد ناموفق` : null, processedAt: new Date() },
    }).catch(() => undefined);
    return { success: true, data: { processed, failed, hotels: r?.hotels, visas: r?.visas, vehicles: r?.vehicles, errors: [] } };
  }

  /* ═══ Pull دستی از REST وردپرس (Backfill / Sync now) ═══ */
  async pullFromWordPress() {
    const root = this.wpRoot();
    let processed = 0, failed = 0;
    const errors: string[] = [];

    for (let page = 1; page <= 10; page++) {
      let posts: any[];
      try {
        const res = await fetch(`${root}/wp/v2/hotel?per_page=100&page=${page}&_embed=1`, {
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) {
          if (page === 1) throw new BadRequestException(`WP REST در دسترس نیست (status ${res.status})`);
          break;
        }
        posts = await res.json();
      } catch (e) {
        if (page === 1) throw new BadRequestException(`اتصال به وردپرس برقرار نشد: ${(e as Error).message}`);
        break;
      }
      if (!Array.isArray(posts) || posts.length === 0) break;

      for (const p of posts) {
        try {
          await this.sync.processWebhook(this.mapPostToDto(p));
          processed++;
        } catch (e) {
          failed++;
          errors.push(`#${p.id}: ${(e as Error).message}`);
        }
      }
      if (posts.length < 100) break;
    }

    this.logger.log(`📥 WP pull done: ${processed} ok, ${failed} failed`);
    return { success: true, data: { processed, failed, errors } };
  }

  private mapPostToDto(p: any): WpWebhookDto {
    const ns = p.ns_meta ?? {};
    const terms = p.ns_terms ?? {};
    const gallery: string[] = Array.isArray(p.ns_gallery)
      ? p.ns_gallery.slice(0, 8).map((g: any) => g.url).filter(Boolean)
      : [];
    const rp = ns.rating_points ?? {};

    const dto: any = {
      wp_post_id: p.id,
      post_type: 'hotel',
      event_type: 'UPDATE',
      slug: p.slug,
      title: this.strip(p.title?.rendered || ''),
      status: p.status,
      excerpt: this.strip(p.excerpt?.rendered || ''),
      featured_image: p.featured_image?.url || undefined,
      gallery,
      city: terms.city?.name || ns.city_en || undefined,
      country: terms.country?.name || ns.country_en || undefined,
      country_code: ns.country_code || undefined,
      address: ns.address || undefined,
      name_en: ns.name_en || undefined,
      stars: ns.stars != null ? Number(ns.stars) : undefined,
      rating: ns.rating != null ? Number(ns.rating) : undefined,
      reviews_count: ns.reviews != null ? Number(ns.reviews) : undefined,
      staff_point: rp.staff != null ? Number(rp.staff) : undefined,
      facilities_point: rp.facilities != null ? Number(rp.facilities) : undefined,
      cleanliness_point: rp.cleanliness != null ? Number(rp.cleanliness) : undefined,
      comfort_point: rp.comfort != null ? Number(rp.comfort) : undefined,
      services_point: rp.services != null ? Number(rp.services) : undefined,
      location_point: rp.location != null ? Number(rp.location) : undefined,
      amenities: Array.isArray(ns.amenities) ? ns.amenities : undefined,
      price: ns.price_usd != null ? Number(ns.price_usd) : undefined,
      currency: ns.currency || undefined,
      booking_link: ns.booking_link || undefined,
      checkin_time: ns.checkin || undefined,
      checkout_time: ns.checkout || undefined,
      hotel_type: ns.hotel_type || undefined,
      categories: Array.isArray(terms.all) ? terms.all.map((t: any) => t.name) : undefined,
    };
    if (ns.lat && ns.lng) dto.coordinates = { lat: Number(ns.lat), lng: Number(ns.lng) };
    return dto as WpWebhookDto;
  }
}