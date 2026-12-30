import { Injectable, Logger, BadRequestException, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { WpWebhookDto } from './dto/wp-webhook.dto';
import { HotelPublishStatus } from '@prisma/client';

@Injectable()
export class WordpressSyncService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WordpressSyncService.name);
  private readonly wpApiUrl: string;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.wpApiUrl = (this.configService.get<string>('WP_API_URL') || 'http://localhost:8080')
      .replace(/\/$/, '');
  }

  /* ═══ Cron پشتیبان: هر N دقیقه pull از وردپرس (اگر وب‌هوک جا افتاد) ═══ */
  private cronTimer?: ReturnType<typeof setInterval>;
  onModuleInit() {
    const minutes = Number(this.configService.get<string>('WP_SYNC_CRON_MINUTES') ?? '10');
    if (!Number.isFinite(minutes) || minutes <= 0) return;
    this.cronTimer = setInterval(() => {
      this.syncAll().catch((e: any) => this.logger.error(`⏰ cron syncAll: ${e?.message}`));
    }, minutes * 60_000);
    this.logger.log(`⏰ WP backup sync cron: every ${minutes} min`);
    /* یک sync کوتاه پس از startup — backfill فیلدهای جدید و جبران وب‌هوک‌های جامانده */
    setTimeout(() => {
      this.syncAll().catch((e: any) => this.logger.error(`boot syncAll: ${e?.message}`));
    }, 15_000);
  }
  onModuleDestroy() { if (this.cronTimer) clearInterval(this.cronTimer); }

  /* ═══════════════════════════════════════════════════════════
     Webhook (POST از وردپرس — روش لحظه‌ای فعلی)
     ═══════════════════════════════════════════════════════════ */
  async processWebhook(dto: WpWebhookDto) {
    const { wp_post_id, event_type } = dto;
    this.logger.log(`🔄 Webhook for WP Post ${wp_post_id}, Event: ${event_type}`);
    try {
      if (event_type === 'CREATE' || event_type === 'UPDATE') {
        await this.handleCreateOrUpdate(dto);
      } else if (event_type === 'DELETE' || event_type === 'TRASH') {
        await this.handleDeleteOrTrash(wp_post_id);
      }
      await this.logSync(wp_post_id, event_type, 'SUCCESS', null);
      return { success: true, message: 'Webhook processed successfully' };
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.logger.error(`❌ Failed webhook for ${wp_post_id}`, err.stack);
      await this.logSync(wp_post_id, event_type, 'FAILED', err.message);
      throw new BadRequestException('Failed to process webhook');
    }
  }

  private async handleCreateOrUpdate(dto: WpWebhookDto) {
    const { post_type } = dto;
    if (post_type === 'hotel') await this.syncHotelFromWebhook(dto);
    else if (post_type === 'visa') await this.syncVisaTypeFromWebhook(dto);
    else if (post_type === 'ship' || post_type === 'train') await this.syncVehicleFromWebhook(dto);
    else this.logger.warn(`Unknown post type: ${post_type}`);
  }

  /* ═══════════════════════════════════════════════════════════
     Sync مستقیم از REST API وردپرس (دکمه "همگام‌سازی اکنون")
     ═══════════════════════════════════════════════════════════ */
  private async wpFetch(path: string): Promise<any[]> {
    const url = `${this.wpApiUrl}${path}`;
    try {
      const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (!res.ok) throw new Error(`WordPress ${res.status} for ${path}`);
      return await res.json() as any[];
    } catch (e: any) {
      this.logger.error(`wpFetch ${path}: ${e.message}`);
      return [];
    }
  }

  async syncAll() {
    const hotels = await this.syncHotelsFromWP();
    const visas = await this.syncVisaTypesFromWP();
    const vehicles = await this.syncVehiclesFromWP();
    return {
      success: true,
      hotels, visas, vehicles,
      summary: {
        hotels: hotels.synced, visas: visas.synced, vehicles: vehicles.synced,
        total: hotels.synced + visas.synced + vehicles.synced,
        failed: (hotels.failed || 0) + (visas.failed || 0) + (vehicles.failed || 0),
      },
    };
  }

  async syncHotelsFromWP() {
    const posts = await this.wpFetch('/wp-json/wp/v2/hotel?per_page=100&_embed');
    let synced = 0, failed = 0;
    for (const p of posts) {
      try {
        await this.upsertVehicleOrHotelFromPost(p, 'hotel');
        synced++;
      } catch (e: any) {
        failed++;
        this.logger.error(`syncHotel ${p.id}: ${e.message}`);
      }
    }
    this.logger.log(`🏨 Synced ${synced}/${posts.length} hotels`);
    return { synced, failed, total: posts.length };
  }

  async syncVisaTypesFromWP() {
    const posts = await this.wpFetch('/wp-json/wp/v2/visa?per_page=100&_embed');
    let synced = 0, failed = 0;
    for (const p of posts) {
      try {
        await this.upsertVisaFromPost(p);
        synced++;
      } catch (e: any) {
        failed++;
        this.logger.error(`syncVisa ${p.id}: ${e.message}`);
      }
    }
    this.logger.log(`🛂 Synced ${synced}/${posts.length} visa types`);
    return { synced, failed, total: posts.length };
  }

  async syncVehiclesFromWP() {
    const ships = await this.wpFetch('/wp-json/wp/v2/ship?per_page=100&_embed');
    const trains = await this.wpFetch('/wp-json/wp/v2/train?per_page=100&_embed');
    const posts = [...ships, ...trains];
    let synced = 0, failed = 0;
    for (const p of posts) {
      try {
        await this.upsertVehicleOrHotelFromPost(p, p.type === 'train' || p.post_type === 'train' ? 'train' : 'ship');
        synced++;
      } catch (e: any) {
        failed++;
        this.logger.error(`syncVehicle ${p.id}: ${e.message}`);
      }
    }
    this.logger.log(`🚢 Synced ${synced}/${posts.length} vehicles (ships+trains)`);
    return { synced, failed, total: posts.length };
  }

  /* ─── نگاشت پست وردپرس → رکورد بک‌اند (برای sync مستقیم) ─── */
  private extractFeatured(p: any): string | null {
    return p._embedded?.['wp:featuredmedia']?.[0]?.source_url
      || p.featured_image
      || p.acf?.featured_image
      || null;
  }
  private extractGallery(p: any): string[] {
    const g = p.acf?.gallery || p.gallery || [];
    if (!Array.isArray(g)) return [];
    return g.map((x: any) => typeof x === 'string' ? x : x.url || x.source_url || '').filter(Boolean);
  }
  private extractAcf(p: any): any {
    return p.acf || p.meta || {};
  }

  private async upsertVehicleOrHotelFromPost(p: any, kind: 'hotel' | 'ship' | 'train') {
    const wpId = Number(p.id);
    const slug = p.slug || `wp-${wpId}`;
    const title = p.title?.rendered || `Post ${wpId}`;
    const acf = this.extractAcf(p);
    const featured = this.extractFeatured(p);
    const gallery = this.extractGallery(p);
    const status = p.status === 'publish';

    if (kind === 'hotel') {
      const existing = await this.prisma.hotel.findUnique({ where: { wpPostId: wpId } });

      /* REST meta با کلیدهای _geo_* / _hotel_* منتشر می‌شود (نه acf.city) */
      const meta = (p.meta ?? {}) as Record<string, any>;
      const nsMeta = (p.ns_meta ?? {}) as Record<string, any>;
      const nsTerms = (p.ns_terms ?? {}) as Record<string, any>;
      const s = (v: any): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
      const n = (v: any): number | null => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : null; };

      /* کشور/شهر از تاکسونومی hotel_category (والد=کشور، فرزند=شهر) */
      const termGroups: any[] = p._embedded?.['wp:term'] ?? [];
      const hotelTerms = termGroups.flat().filter((t: any) => t?.taxonomy === 'hotel_category');
      const cityTerm = hotelTerms.find((t: any) => Number(t.parent) > 0);
      const countryTerm = hotelTerms.find((t: any) => Number(t.parent) === 0);

      const lat = Number(meta._geo_lat ?? nsMeta.lat); const lng = Number(meta._geo_lng ?? nsMeta.lng);
      const coords = acf.coordinates ?? (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0) ? { lat, lng } : null);

      let amenities: any[] = Array.isArray(acf.amenities) ? acf.amenities : (Array.isArray(nsMeta.amenities) ? nsMeta.amenities : []);
      if (!amenities.length && meta._hotel_amenities) {
        try { const a = typeof meta._hotel_amenities === 'string' ? JSON.parse(meta._hotel_amenities) : meta._hotel_amenities; if (Array.isArray(a)) amenities = a; } catch { /* noop */ }
      }

      const data = {
        wpPostId: wpId, slug, name: title,
        publishStatus: status ? HotelPublishStatus.PUBLISHED : HotelPublishStatus.DRAFT,
        nameEn: s(acf.name_en) ?? s(nsMeta.name_en) ?? s(meta._geo_name_en) ?? existing?.nameEn ?? null,
        city: s(acf.city) ?? s(nsTerms.city?.name) ?? s(meta._geo_city) ?? s(cityTerm?.name) ?? existing?.city ?? null,
        country: s(acf.country) ?? s(nsTerms.country?.name) ?? s(meta._geo_country) ?? s(countryTerm?.name) ?? existing?.country ?? null,
        countryCode: s(acf.country_code) ?? s(meta._geo_country_code) ?? existing?.countryCode ?? null,
        address: s(acf.address) ?? s(nsMeta.address) ?? s(meta._geo_address) ?? existing?.address ?? null,
        stars: n(acf.stars) ?? n(nsMeta.stars) ?? n(meta._geo_stars) ?? n(meta._hotel_stars) ?? existing?.stars ?? null,
        rating: n(acf.rating) ?? n(nsMeta.rating) ?? n(meta._geo_rating) ?? n(meta._hotel_rating) ?? existing?.rating ?? null,
        reviewsCount: n(acf.reviews_count) ?? n(nsMeta.reviews) ?? n(meta._geo_reviews) ?? n(meta._hotel_reviews_count) ?? existing?.reviewsCount ?? null,
        staffPoint: acf.staff_point ?? existing?.staffPoint ?? null,
        facilitiesPoint: acf.facilities_point ?? existing?.facilitiesPoint ?? null,
        cleanlinessPoint: acf.cleanliness_point ?? existing?.cleanlinessPoint ?? null,
        comfortPoint: acf.comfort_point ?? existing?.comfortPoint ?? null,
        servicesPoint: acf.services_point ?? existing?.servicesPoint ?? null,
        locationPoint: acf.location_point ?? existing?.locationPoint ?? null,
        featuredImage: featured ?? existing?.featuredImage ?? null,
        galleryImages: gallery.length ? gallery.map((url: string) => ({ url, isPrimary: false })) : (existing?.galleryImages ?? []),
        amenities: amenities.length ? amenities : (existing?.amenities ?? []),
        amenitiesCount: amenities.length || (existing?.amenitiesCount ?? 0),
        coordinates: coords ?? existing?.coordinates ?? null,
        nearbyPlaces: Array.isArray(acf.nearby_places) && acf.nearby_places.length ? acf.nearby_places : (existing?.nearbyPlaces ?? []),
        price: n(acf.price) ?? n(nsMeta.price_usd) ?? n(meta._hotel_price_usd) ?? existing?.price ?? null,
        priceFormatted: s(acf.price_formatted) ?? existing?.priceFormatted ?? null,
        currency: s(acf.currency) ?? s(nsMeta.currency) ?? s(meta._hotel_currency) ?? existing?.currency ?? 'USD',
        bookingLink: s(acf.booking_link) ?? s(nsMeta.booking_link) ?? s(meta._hotel_booking_link) ?? existing?.bookingLink ?? null,
        checkinTime: s(acf.checkin_time) ?? s(nsMeta.checkin) ?? s(meta._hotel_checkin) ?? existing?.checkinTime ?? null,
        checkoutTime: s(acf.checkout_time) ?? s(nsMeta.checkout) ?? s(meta._hotel_checkout) ?? existing?.checkoutTime ?? null,
        checkinPolicy: s(acf.checkin_policy) ?? existing?.checkinPolicy ?? null,
        checkoutPolicy: s(acf.checkout_policy) ?? existing?.checkoutPolicy ?? null,
        expensesPolicy: s(acf.expenses_policy) ?? existing?.expensesPolicy ?? null,
        ageRestriction: s(acf.age_restriction) ?? existing?.ageRestriction ?? null,
        petsPolicy: s(acf.pets_policy) ?? existing?.petsPolicy ?? null,
        shortDescription: p.excerpt?.rendered?.replace(/<[^>]+>/g, '') ?? existing?.shortDescription ?? null,
        fullContent: p.content?.rendered ?? existing?.fullContent ?? null,
        instructions: s(acf.instructions) ?? existing?.instructions ?? null,
        seoTitle: s(acf.seo_title) ?? existing?.seoTitle ?? null,
        seoDescription: s(acf.seo_description) ?? existing?.seoDescription ?? null,
        seoImage: s(acf.seo_image) ?? existing?.seoImage ?? null,
        focusKeyword: s(acf.focus_keyword) ?? existing?.focusKeyword ?? null,
        ogImage: s(acf.og_image) ?? existing?.ogImage ?? null,
        canonical: s(acf.canonical) ?? existing?.canonical ?? null,
        acfFields: acf, hotelType: s(acf.hotel_type) ?? s(nsMeta.hotel_type) ?? s(meta._hotel_type) ?? existing?.hotelType ?? null,
        propertyToken: s(acf.property_token) ?? existing?.propertyToken ?? null,
        externalId: s(acf.external_id) ?? existing?.externalId ?? null,
        faq: Array.isArray(acf.faq) && acf.faq.length ? acf.faq : (existing?.faq ?? []),
        tags: Array.isArray(acf.tags) && acf.tags.length ? acf.tags : (existing?.tags ?? []),
        categories: Array.isArray(acf.categories) && acf.categories.length ? acf.categories : (hotelTerms.length ? hotelTerms.map((t: any) => t.name) : (existing?.categories ?? [])),
        lastSyncedAt: new Date(), displayStatus: status,
      };
      if (existing) {
        await this.prisma.hotel.update({ where: { id: existing.id }, data: { ...data, contentVersion: { increment: 1 } } });
      } else {
        await this.prisma.hotel.create({ data });
      }
    } else {
      // ship or train
      const vehicleKind = kind === 'train' ? 'TRAIN' : 'SHIP';
      const existing = await this.prisma.vehicle.findUnique({ where: { wpPostId: wpId } });
      const common = {
        wpPostId: wpId, slug, name: title, kind: vehicleKind as any,
        nameEn: acf.name_en ?? null, operator: acf.operator ?? null,
        stars: acf.stars ?? null, capacity: acf.capacity ?? null,
        featuredImage: featured, galleryImages: gallery.length ? gallery : [],
        amenities: acf.amenities || [], specs: acf.specs ?? acf ?? {},
        shortDescription: p.excerpt?.rendered?.replace(/<[^>]+>/g, '') ?? null,
        fullDescription: p.content?.rendered ?? null,
        seoTitle: acf.seo_title ?? null, seoDescription: acf.seo_description ?? null,
        seoImage: acf.seo_image ?? null, focusKeyword: acf.focus_keyword ?? null,
        ogImage: acf.og_image ?? null, canonical: acf.canonical ?? null,
        isActive: status, syncStatus: 'SYNCED', lastSyncedAt: new Date(), source: 'wordpress',
      };
      if (existing) {
        await this.prisma.vehicle.update({ where: { id: existing.id }, data: { ...common, contentVersion: { increment: 1 } } });
      } else {
        await this.prisma.vehicle.create({ data: { ...common, contentVersion: 1 } });
      }
    }
  }

  /* ═══ ساخت/آپدیت variantها + قیمت‌ها از ردیف‌های prices وردپرس ═══ */
  private async syncVisaVariants(visaTypeId: string, prices: any[]) {
    const rows = Array.isArray(prices) ? prices : [];
    const seen: string[] = [];
    let order = 0;
    for (const r of rows) {
      const wpVariantId = String(r?.id ?? '').trim();
      const price = Number(r?.price ?? 0);
      if (!wpVariantId || !(price > 0)) continue;
      seen.push(wpVariantId);
      const variant = await this.prisma.visaVariant.upsert({
        where: { visaTypeId_wpVariantId: { visaTypeId, wpVariantId } },
        create: { visaTypeId, wpVariantId, type: String(r?.type ?? ''), duration: r?.duration ?? null, person: r?.person ?? null, sortOrder: order, isActive: true },
        update: { type: String(r?.type ?? ''), duration: r?.duration ?? null, person: r?.person ?? null, sortOrder: order, isActive: true },
      });
      const currency = String(r?.currency ?? 'USD');
      const existingPrice = await this.prisma.visaPrice.findUnique({ where: { variantId: variant.id } });
      if (existingPrice) {
        const changed = existingPrice.price !== price || existingPrice.currency !== currency;
        await this.prisma.visaPrice.update({ where: { variantId: variant.id }, data: { price, currency, ...(changed ? { contentVersion: { increment: 1 } } : {}) } });
      } else {
        await this.prisma.visaPrice.create({ data: { variantId: variant.id, price, currency, contentVersion: 1 } });
      }
      order++;
    }
    await this.prisma.visaVariant.updateMany({ where: { visaTypeId, wpVariantId: { notIn: seen }, isActive: true }, data: { isActive: false } });
  }

  private async upsertVisaFromPost(p: any) {
    const wpId = Number(p.id);
    const slug = p.slug || `wp-${wpId}`;
    const title = p.title?.rendered || `Visa ${wpId}`;
    const info = p.visa_info || {};
    const status = p.status === 'publish';
    const existing = await this.prisma.visaType.findUnique({ where: { wpPostId: wpId } });
    const common = {
      wpPostId: wpId, slug, title,
      shortDescription: p.excerpt?.rendered?.replace(/<[^>]+>/g, '') ?? null,
      fullContent: p.content?.rendered ?? null,
      basePrice: typeof info.price_min === 'number' ? info.price_min : null,
      currency: info.currency || 'USD',
      prices: info.prices ?? null,
      issueTime: info.issue ?? null, expiryTime: info.expiry ?? null,
      requiredDocuments: info.documents ?? null,
      bannerImage: info.banner ?? null,
      featuredImage: this.extractFeatured(p),
      gallery: this.extractGallery(p),
      isActive: status, syncStatus: 'SYNCED', lastSyncedAt: new Date(),
    };
    let visaTypeId: string;
    if (existing) {
      await this.prisma.visaType.update({ where: { id: existing.id }, data: { ...common, contentVersion: { increment: 1 } } });
      visaTypeId = existing.id;
    } else {
      const created = await this.prisma.visaType.create({ data: { ...common, contentVersion: 1 } });
      visaTypeId = created.id;
    }
    if (Array.isArray(info.prices)) await this.syncVisaVariants(visaTypeId, info.prices);
  }

  /* ═══════════════════════════════════════════════════════════
     Webhook handlers (روش‌های قدیمی که توسط webhook فراخوانی می‌شوند)
     ═══════════════════════════════════════════════════════════ */
  private async syncHotelFromWebhook(dto: WpWebhookDto) {
    const { wp_post_id, slug, title, status } = dto;
    let publishStatus: HotelPublishStatus = HotelPublishStatus.DRAFT;
    if (status === 'publish') publishStatus = HotelPublishStatus.PUBLISHED;
    else if (status === 'trash') publishStatus = HotelPublishStatus.INACTIVE;

    const existingHotel = await this.prisma.hotel.findUnique({ where: { wpPostId: wp_post_id } });
    const galleryImages: any[] = [];
    if (dto.featured_image) galleryImages.push({ url: dto.featured_image, isPrimary: true });
    if (dto.gallery && Array.isArray(dto.gallery))
      galleryImages.push(...dto.gallery.map(url => ({ url, isPrimary: false })));

    if (existingHotel) {
      if (slug && existingHotel.slug !== slug) {
        await this.prisma.hotelSlug.create({ data: { slug: existingHotel.slug, hotelId: existingHotel.id } });
      }
      await this.prisma.hotel.update({
        where: { id: existingHotel.id },
        data: {
          slug: slug || existingHotel.slug, name: title || existingHotel.name, publishStatus,
          nameEn: dto.name_en || existingHotel.nameEn,
          city: dto.city || existingHotel.city, country: dto.country || existingHotel.country,
          countryCode: dto.country_code || existingHotel.countryCode, address: dto.address || existingHotel.address,
          stars: dto.stars ?? existingHotel.stars, rating: dto.rating ?? existingHotel.rating,
          reviewsCount: dto.reviews_count ?? existingHotel.reviewsCount,
          staffPoint: dto.staff_point ?? existingHotel.staffPoint,
          facilitiesPoint: dto.facilities_point ?? existingHotel.facilitiesPoint,
          cleanlinessPoint: dto.cleanliness_point ?? existingHotel.cleanlinessPoint,
          comfortPoint: dto.comfort_point ?? existingHotel.comfortPoint,
          servicesPoint: dto.services_point ?? existingHotel.servicesPoint,
          locationPoint: dto.location_point ?? existingHotel.locationPoint,
          featuredImage: dto.featured_image || existingHotel.featuredImage,
          galleryImages: galleryImages.length > 0 ? galleryImages : existingHotel.galleryImages,
          amenities: dto.amenities || existingHotel.amenities,
          amenitiesCount: dto.amenities?.length ?? existingHotel.amenitiesCount,
          coordinates: dto.coordinates ? dto.coordinates : existingHotel.coordinates,
          nearbyPlaces: dto.nearby_places || existingHotel.nearbyPlaces,
          price: dto.price ?? existingHotel.price,
          priceFormatted: dto.price_formatted || existingHotel.priceFormatted,
          currency: dto.currency || existingHotel.currency,
          bookingLink: dto.booking_link || existingHotel.bookingLink,
          checkinTime: dto.checkin_time || existingHotel.checkinTime,
          checkoutTime: dto.checkout_time || existingHotel.checkoutTime,
          checkinPolicy: dto.checkin_policy || existingHotel.checkinPolicy,
          checkoutPolicy: dto.checkout_policy || existingHotel.checkoutPolicy,
          expensesPolicy: dto.expenses_policy || existingHotel.expensesPolicy,
          ageRestriction: dto.age_restriction || existingHotel.ageRestriction,
          petsPolicy: dto.pets_policy || existingHotel.petsPolicy,
          shortDescription: dto.excerpt || existingHotel.shortDescription,
          fullContent: dto.content || existingHotel.fullContent,
          instructions: dto.instructions || existingHotel.instructions,
          seoTitle: dto.seo_title || existingHotel.seoTitle,
          seoDescription: dto.seo_description || existingHotel.seoDescription,
          seoImage: dto.seo_image || existingHotel.seoImage,
          focusKeyword: dto.focus_keyword || existingHotel.focusKeyword,
          ogImage: dto.og_image || existingHotel.ogImage,
          canonical: dto.canonical || existingHotel.canonical,
          acfFields: dto.acf_fields || existingHotel.acfFields,
          hotelType: dto.hotel_type || existingHotel.hotelType,
          propertyToken: dto.property_token || existingHotel.propertyToken,
          externalId: dto.external_id || existingHotel.externalId,
          faq: dto.faq || existingHotel.faq,
          tags: dto.tags || existingHotel.tags,
          categories: dto.categories || existingHotel.categories,
          lastSyncedAt: new Date(), contentVersion: { increment: 1 },
        },
      });
    } else {
      if (!slug || !title) throw new Error('Slug and Title are required');
      await this.prisma.hotel.create({
        data: {
          wpPostId: wp_post_id, slug, name: title, publishStatus,
          nameEn: dto.name_en, city: dto.city, country: dto.country,
          countryCode: dto.country_code, address: dto.address,
          stars: dto.stars, rating: dto.rating, reviewsCount: dto.reviews_count,
          staffPoint: dto.staff_point, facilitiesPoint: dto.facilities_point,
          cleanlinessPoint: dto.cleanliness_point, comfortPoint: dto.comfort_point,
          servicesPoint: dto.services_point, locationPoint: dto.location_point,
          featuredImage: dto.featured_image,
          galleryImages: galleryImages.length > 0 ? galleryImages : [],
          amenities: dto.amenities || [], amenitiesCount: dto.amenities?.length || 0,
          coordinates: dto.coordinates, nearbyPlaces: dto.nearby_places || [],
          price: dto.price, priceFormatted: dto.price_formatted, currency: dto.currency,
          bookingLink: dto.booking_link, checkinTime: dto.checkin_time, checkoutTime: dto.checkout_time,
          checkinPolicy: dto.checkin_policy, checkoutPolicy: dto.checkout_policy,
          expensesPolicy: dto.expenses_policy, ageRestriction: dto.age_restriction,
          petsPolicy: dto.pets_policy, shortDescription: dto.excerpt, fullContent: dto.content,
          instructions: dto.instructions, seoTitle: dto.seo_title, seoDescription: dto.seo_description,
          seoImage: dto.seo_image, focusKeyword: dto.focus_keyword, ogImage: dto.og_image,
          canonical: dto.canonical, acfFields: dto.acf_fields, hotelType: dto.hotel_type,
          propertyToken: dto.property_token, externalId: dto.external_id,
          faq: dto.faq, tags: dto.tags || [], categories: dto.categories || [],
          lastSyncedAt: new Date(),
        },
      });
    }
  }

  private async syncVisaTypeFromWebhook(dto: WpWebhookDto) {
    const { wp_post_id, slug, title, status } = dto;
    const isActive = status === 'publish';
    const existing = await this.prisma.visaType.findUnique({ where: { wpPostId: wp_post_id } });
    const commonData = {
      slug: slug || existing?.slug, title: title || existing?.title,
      shortDescription: dto.excerpt || existing?.shortDescription,
      fullContent: dto.content || existing?.fullContent,
      basePrice: dto.base_price ?? existing?.basePrice,
      currency: dto.currency || existing?.currency || 'USD',
      prices: dto.prices || existing?.prices,
      processingDays: dto.processing_days ?? existing?.processingDays,
      validityDays: dto.validity_days ?? existing?.validityDays,
      issueTime: dto.issue_time || existing?.issueTime,
      expiryTime: dto.expiry_time || existing?.expiryTime,
      entryType: dto.entry_type || existing?.entryType,
      visaType: dto.visa_type || existing?.visaType,
      requiredDocuments: dto.required_documents || existing?.requiredDocuments,
      bannerImage: dto.banner_image || existing?.bannerImage,
      featuredImage: dto.featured_image || existing?.featuredImage,
      gallery: dto.gallery || existing?.gallery,
      seoTitle: dto.seo_title || existing?.seoTitle,
      seoDescription: dto.seo_description || existing?.seoDescription,
      focusKeyword: dto.focus_keyword || existing?.focusKeyword,
      isActive, syncStatus: 'SYNCED', lastSyncedAt: new Date(),
    };
    let visaTypeId: string;
    if (existing) {
      await this.prisma.visaType.update({ where: { id: existing.id }, data: { ...commonData, contentVersion: { increment: 1 } } });
      visaTypeId = existing.id;
    } else {
      if (!slug || !title) throw new Error('Slug and Title are required');
      const created = await this.prisma.visaType.create({ data: { wpPostId: wp_post_id, ...commonData, slug, title, contentVersion: 1 } });
      visaTypeId = created.id;
    }
    if (Array.isArray(dto.prices)) await this.syncVisaVariants(visaTypeId, dto.prices);
  }

  private async syncVehicleFromWebhook(dto: WpWebhookDto) {
    const { wp_post_id, slug, title, status, post_type } = dto;
    const kind = post_type === 'ship' ? 'SHIP' : 'TRAIN';
    const isActive = status === 'publish';
    const existing = await this.prisma.vehicle.findUnique({ where: { wpPostId: wp_post_id } });
    const gallery = Array.isArray(dto.gallery) ? dto.gallery : [];
    const common = {
      kind: kind as any, slug: slug || existing?.slug, name: title || existing?.name,
      nameEn: dto.name_en ?? existing?.nameEn, operator: dto.operator ?? existing?.operator,
      stars: dto.stars ?? existing?.stars, capacity: dto.capacity ?? existing?.capacity,
      featuredImage: dto.featured_image ?? existing?.featuredImage,
      galleryImages: gallery.length ? gallery : (existing?.galleryImages ?? []),
      amenities: dto.amenities ?? existing?.amenities ?? [],
      specs: dto.specs ?? dto.acf_fields ?? existing?.specs ?? {},
      shortDescription: dto.excerpt ?? existing?.shortDescription,
      fullDescription: dto.content ?? existing?.fullDescription,
      seoTitle: dto.seo_title ?? existing?.seoTitle,
      seoDescription: dto.seo_description ?? existing?.seoDescription,
      seoImage: dto.seo_image ?? existing?.seoImage,
      focusKeyword: dto.focus_keyword ?? existing?.focusKeyword,
      ogImage: dto.og_image ?? existing?.ogImage,
      canonical: dto.canonical ?? existing?.canonical,
      isActive, syncStatus: 'SYNCED', lastSyncedAt: new Date(), source: 'wordpress',
    };
    if (existing) {
      await this.prisma.vehicle.update({ where: { id: existing.id }, data: { ...common, contentVersion: { increment: 1 } } });
    } else {
      if (!slug || !title) throw new Error('Slug and Title are required');
      await this.prisma.vehicle.create({ data: { wpPostId: wp_post_id, ...common, slug, name: title, contentVersion: 1 } });
    }
  }

  private async handleDeleteOrTrash(wpPostId: number) {
    const hotel = await this.prisma.hotel.findUnique({ where: { wpPostId } });
    if (hotel) {
      await this.prisma.hotel.update({
        where: { id: hotel.id },
        data: { publishStatus: HotelPublishStatus.REMOVED_FROM_WORDPRESS, displayStatus: false },
      });
      return;
    }
    const visaType = await this.prisma.visaType.findUnique({ where: { wpPostId } });
    if (visaType) {
      await this.prisma.visaType.update({ where: { id: visaType.id }, data: { isActive: false, syncStatus: 'REMOVED' } });
    }
    const vehicle = await this.prisma.vehicle.findUnique({ where: { wpPostId } });
    if (vehicle) {
      await this.prisma.vehicle.update({ where: { id: vehicle.id }, data: { isActive: false, syncStatus: 'REMOVED' } });
    }
  }

  private async logSync(wpPostId: number, eventType: string, status: string, errorMessage: string | null) {
    await this.prisma.syncLog.create({
      data: { wpPostId, eventType, status, errorMessage, processedAt: new Date() },
    });
  }
}
