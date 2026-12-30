import { forwardRef, HttpException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../redis/redis.module';
import Redis from 'ioredis';
import { SettingsService } from '../settings/settings.service';
import { ProviderChainService } from './provider-chain.service';
import { WpContentService, WpEntity, titleSimilarity, trimWords } from './wp-content.service';
import { ChatService } from './chat.service';
import { fill } from '../settings/defaults';
import { PLAN_SCHEMA } from './schemas';
import { AiCtx } from './chat.service';

const MAX_ATTEMPTS = 3;
const LOCK_TTL = 150;

@Injectable()
export class TripPlannerService {
  private readonly logger = new Logger(TripPlannerService.name);
  constructor(
    private prisma: PrismaService, @Inject(REDIS) private redis: Redis,
    private settings: SettingsService, private chain: ProviderChainService,
    private wp: WpContentService, @Inject(forwardRef(() => ChatService)) private chat: ChatService,
    @InjectQueue('ai-trip') private queue: Queue,
  ) {}

  private async planLimit(ctx: AiCtx) {
    const ai: any = await this.settings.getGroup('ai');
    const prompts: any = await this.settings.getGroup('ai_prompts');
    const isUser = !!ctx.userId;
    const max = isUser ? ai.limits.user_plans_daily : ai.limits.guest_plans_daily;
    const id = isUser ? 'u' + ctx.userId : 'ip' + ctx.ip;
    const key = `ai:plan:${id}:${new Date().toISOString().slice(0, 10)}`;
    let count = 0;
    try { count = parseInt((await this.redis.get(key)) || '0'); } catch {}
    if (count >= max) {
      throw new HttpException(
        { message: fill(isUser ? prompts.user_plan_limit : prompts.guest_plan_limit, { max }), code: isUser ? 'RATE_LIMIT_EXCEEDED' : 'SIGNUP_REQUIRED' },
        429,
      );
    }
    return { key, remaining: max - count - 1 };
  }

  /* ═══ ساخت برنامه (generate) ═══ */
  async create(input: any, ctx: AiCtx) {
    const ai: any = await this.settings.getGroup('ai');
    if (!ai.enabled || !(ai.keys || []).length) throw new HttpException({ message: 'کلید API برنامه سفر تنظیم نشده.' }, 503);
    const days = Math.min(14, Math.max(2, parseInt(input.days) || 3));
    const dest = String(input.destination || '').trim();
    if (!dest) throw new HttpException({ message: 'مقصد الزامی است' }, 400);
    const { key, remaining } = await this.planLimit(ctx);

    const cached = await this.prisma.aiTripPlan.findFirst({
      where: { destination: dest, days, budgetLevel: input.budget_level || 'medium', status: 'completed', createdAt: { gt: new Date(Date.now() - (ai.features.smart_cache_hours || 24) * 3600_000) } },
      orderBy: { createdAt: 'desc' },
    });
    if (cached) {
      const copy = await this.prisma.aiTripPlan.create({
        data: {
          userId: ctx.userId || null, sessionId: ctx.sessionId, ipAddress: ctx.ip,
          destination: cached.destination, country: cached.country, days: cached.days,
          budgetLevel: cached.budgetLevel, interests: cached.interests as any, travelers: cached.travelers,
          startDate: cached.startDate, status: 'completed', attempts: 1,
          tripTitle: cached.tripTitle, tripSummary: cached.tripSummary, daysPlan: cached.daysPlan as any,
          tips: cached.tips as any, totalBudgetMin: cached.totalBudgetMin, totalBudgetMax: cached.totalBudgetMax,
          currency: cached.currency, recommendedHotel: cached.recommendedHotel as any,
          modelUsed: cached.modelUsed, tokensUsed: 0, generationTimeMs: 0,
          expiresAt: new Date(Date.now() + 365 * 86400_000),
        },
      });
      return { success: true, plan_id: copy.id, status: 'completed', cached: true, plan: this.format(copy), remaining_today: remaining };
    }

    const row = await this.prisma.aiTripPlan.create({
      data: {
        userId: ctx.userId || null, sessionId: ctx.sessionId, ipAddress: ctx.ip,
        destination: dest, country: input.country || null, days,
        budgetLevel: input.budget_level || 'medium', interests: input.interests || [],
        travelers: Math.min(20, Math.max(1, parseInt(input.travelers) || 2)),
        startDate: input.start_date || null, status: 'pending',
        expiresAt: new Date(Date.now() + 365 * 86400_000),
      },
    });
    try { const v = await this.redis.incr(key); if (v === 1) await this.redis.expire(key, 86400); } catch {}
    await this.queue.add('generate', { planId: row.id }, { jobId: `plan-${row.id}`, attempts: MAX_ATTEMPTS, backoff: { type: 'exponential', delay: 8000 }, removeOnComplete: 100, removeOnFail: 200 });
    return { success: true, plan_id: row.id, status: 'pending', message: 'برنامه در صف ساخت قرار گرفت', poll_url: `/ai/trip/plan/${row.id}`, remaining_today: remaining };
  }

  /* ═══ context سایت: هتل/تور از Node + جاذبه/رستوران/راهنما از WP ═══ */
  async collectContext(input: any) {
    const ai: any = await this.settings.getGroup('ai');
    const city = input.destination;
    const cacheKey = 'ai:ctx:' + city.trim().toLowerCase();
    try { const hit = await this.redis.get(cacheKey); if (hit) return JSON.parse(hit); } catch {}

    const [hotels, tours, restaurants, destinations, guides] = await Promise.all([
      this.prisma.hotel.findMany({ where: { publishStatus: 'PUBLISHED', displayStatus: true, city: { contains: city, mode: 'insensitive' } }, take: 5, orderBy: { rating: 'desc' } }),
      this.prisma.tour.findMany({ where: { status: { in: ['PUBLISHED', 'SELLING'] }, destination: { name: { contains: city, mode: 'insensitive' } } }, take: 3, include: { destination: true } }),
      this.wp.cityPosts(['restaurant'], city, 5),
      this.wp.cityPosts(['destination'], city, 10),
      this.wp.cityPosts(['travelguide'], city, 3),
    ]);
    const ctx = {
      hotels: hotels.map((h) => ({ title: h.name, slug: h.slug, stars: h.stars || 3 })),
      tours: tours.map((t) => ({ title: t.title, slug: t.slug, days: t.durationDays })),
      restaurants: restaurants.map((r) => ({ title: r.title, slug: r.slug })),
      destinations: destinations.map((d) => ({ title: d.title, slug: d.slug })),
      guides: guides.map((g) => ({ title: g.title, slug: g.slug })),
    };
    try { await this.redis.set(cacheKey, JSON.stringify(ctx), 'EX', (ai.features.context_cache_hours || 6) * 3600); } catch {}
    return ctx;
  }

  private buildPrompt(input: any, ctx: any, template: string): string {
    const budgetLabel: any = { economy: 'اقتصادی و به‌صرفه', medium: 'متوسط و متعادل', luxury: 'لوکس و بی‌نظیر' };
    const section = (title: string, empty: string, items: string[]) => items.length ? `${title}\n${items.join('\n')}\n` : empty + '\n';
    const siteData =
      section('هتل‌های موجود در سایت ما برای این شهر:', 'هتل خاصی در سایت ما برای این شهر ثبت نشده، خودت پیشنهاد بده.', ctx.hotels.map((h: any) => `- «${h.title}» (${h.stars} ستاره) - slug: ${h.slug}`)) +
      section('رستوران‌های موجود در سایت ما:', 'رستوران خاصی در سایت ما ثبت نشده، خودت پیشنهاد بده.', ctx.restaurants.map((r: any) => `- «${r.title}» - slug: ${r.slug}`)) +
      section('جاذبه‌های گردشگری موجود در سایت ما:', 'جاذبه خاصی در سایت ما ثبت نشده، خودت پیشنهاد بده.', ctx.destinations.map((d: any) => `- «${d.title}» - slug: ${d.slug}`)) +
      section('تورهای موجود سایت ما برای این مقصد (در صورت مرتبط بودن پیشنهاد بده):', 'توری برای این مقصد نداریم.', ctx.tours.map((t: any) => `- «${t.title}»${t.days ? ` (${t.days} روزه)` : ''} - slug: ${t.slug} - entity_type: tour`)) +
      section('راهنماهای سفر سایت ما (برای نکته‌ها و tips استفاده کن):', '', ctx.guides.map((g: any) => `- «${g.title}»`));
    return fill(template, {
      destination: input.destination, country: input.country || 'نامشخص', days: input.days,
      budget_label: budgetLabel[input.budget_level] || 'متوسط و متعادل', travelers: input.travelers,
      interests_line: input.interests?.length ? 'علاقه‌مندی‌های کاربر: ' + input.interests.join('، ') : 'علاقه‌مندی خاصی ذکر نشده، ترکیبی متنوع پیشنهاد بده',
      site_data: siteData,
    });
  }

  /* ═══ پردازش برنامه — پورت process_plan ═══ */
  async process(planId: number): Promise<void> {
    let locked = false;
    try { locked = (await this.redis.set(`ai:job:lock:${planId}`, String(planId), 'EX', LOCK_TTL, 'NX')) === 'OK'; } catch { locked = true; }
    if (!locked) throw new Error('job lock busy — retry');
    try {
      const row = await this.prisma.aiTripPlan.findUnique({ where: { id: planId } });
      if (!row || row.status !== 'pending') return;
      const attempts = row.attempts + 1;
      if (attempts > MAX_ATTEMPTS) {
        await this.prisma.aiTripPlan.update({ where: { id: planId }, data: { status: 'failed', errorMessage: 'Max attempts exceeded' } });
        return;
      }
      await this.prisma.aiTripPlan.update({ where: { id: planId }, data: { attempts } });
      const input = { destination: row.destination, country: row.country, days: row.days, budget_level: row.budgetLevel, interests: row.interests as any[], travelers: row.travelers, start_date: row.startDate };
      const prompts: any = await this.settings.getGroup('ai_prompts');
      const ctx = await this.collectContext(input);
      const prompt = this.buildPrompt(input, ctx, prompts.plan);
      this.logger.log(`🤖 AI Trip #${planId} → generating (attempt ${attempts})`);
      const result = await this.chain.generateJson(prompt, PLAN_SCHEMA, { temperature: 0.8, maxTokens: 16384, timeoutMs: 90000 }, 'plan');
      if (result.success) {
        const data = this.sanitize(result.data, ctx);
        await this.prisma.aiTripPlan.update({
          where: { id: planId },
          data: {
            tripTitle: data.title || null, tripSummary: data.summary || null,
            daysPlan: data.days || [], tips: data.tips || [],
            totalBudgetMin: data.total_budget_min ?? null, totalBudgetMax: data.total_budget_max ?? null,
            currency: data.currency || 'USD', recommendedHotel: data.recommended_hotel ?? null,
            modelUsed: result.usage?.model || null, tokensUsed: result.usage?.total_tokens || 0,
            generationTimeMs: result.usage?.duration_ms || 0,
            status: 'completed', errorMessage: null, lastViewedAt: new Date(),
          },
        });
        this.logger.log(`✅ AI Trip #${planId} completed in ${result.usage?.duration_ms}ms`);
      } else {
        this.logger.warn(`❌ AI Trip #${planId} attempt ${attempts}: ${result.error}`);
        await this.prisma.aiTripPlan.update({
          where: { id: planId },
          data: attempts >= MAX_ATTEMPTS ? { status: 'failed', errorMessage: result.error } : { errorMessage: result.error },
        });
        if (attempts < MAX_ATTEMPTS) throw new Error(result.error || 'provider failed');
      }
    } finally {
      try { await this.redis.del(`ai:job:lock:${planId}`); } catch {}
    }
  }

  /** ضد توهم: فقط slugهای واقعی سایت — پورت sanitize_plan_entities */
  private sanitize(data: any, ctx: any): any {
    const sets: Record<string, Set<string>> = {
      hotel: new Set(ctx.hotels.map((h: any) => h.slug)),
      restaurant: new Set(ctx.restaurants.map((r: any) => r.slug)),
      destination: new Set(ctx.destinations.map((d: any) => d.slug)),
      tour: new Set(ctx.tours.map((t: any) => t.slug)),
    };
    for (const day of data.days || []) {
      for (const act of day.activities || []) {
        const t = act.entity_type, s = act.slug;
        if (s && t && sets[t]) {
          if (!sets[t].has(s)) { act.slug = null; act.entity_type = 'custom'; }
        } else { act.slug = null; if (t && t !== 'custom') act.entity_type = 'custom'; }
      }
    }
    if (data.recommended_hotel?.slug && !sets.hotel.has(data.recommended_hotel.slug)) data.recommended_hotel.slug = null;
    return data;
  }

  /* ═══ دریافت برنامه + پردازش inline (پورت get_plan) ═══ */
  async getPlan(planId: number, ctx: AiCtx) {
    let row = await this.prisma.aiTripPlan.findUnique({ where: { id: planId } });
    if (!row) throw new NotFoundException({ message: 'برنامه یافت نشد' });
    const isOwner = (ctx.userId && row.userId === ctx.userId) || (!row.userId && row.sessionId === ctx.sessionId);
    if (!isOwner) throw new HttpException({ message: 'دسترسی غیرمجاز' }, 403);

    if (row.status === 'pending') {
      const age = (Date.now() - row.createdAt.getTime()) / 1000;
      let lockBusy = false;
      try { lockBusy = (await this.redis.exists(`ai:job:lock:${planId}`)) === 1; } catch {}
      const cdKey = `ai:inline:${planId}`;
      let cooldown = false;
      try { cooldown = (await this.redis.exists(cdKey)) === 1; } catch {}
      if (age > 15 && !lockBusy && !cooldown && row.attempts < MAX_ATTEMPTS) {
        try { await this.redis.set(cdKey, '1', 'EX', 30); } catch {}
        this.logger.log(`🔄 AI Trip #${planId}: inline processing (age ${Math.round(age)}s)`);
        try { await this.process(planId); } catch {}
        row = await this.prisma.aiTripPlan.findUnique({ where: { id: planId } });
      }
      if (row.status === 'pending' && row.attempts >= MAX_ATTEMPTS) {
        row = await this.prisma.aiTripPlan.update({ where: { id: planId }, data: { status: 'failed', errorMessage: 'Max attempts exceeded (pending timeout)' } });
      }
    }
    if (row.status === 'completed') {
      this.prisma.aiTripPlan.update({ where: { id: planId }, data: { viewCount: { increment: 1 }, lastViewedAt: new Date() } }).catch(() => {});
    }
    return this.format(row);
  }

  /* ═══ موجودیت‌های برنامه برای نقشه — پورت get_plan_entities ═══ */
  async getPlanEntities(planId: number) {
    const row = await this.prisma.aiTripPlan.findUnique({ where: { id: planId } });
    if (!row) throw new NotFoundException({ message: 'برنامه یافت نشد' });
    const days: any[] = (row.daysPlan as any[]) || [];
    const hotel: any = row.recommendedHotel;
    const bySlug = new Map<string, { entity: WpEntity; days: number[] }>();

    const add = async (typeHint: string, slug: string, title: string, day: number) => {
      if (!slug && !title) return;
      const e = await this.resolveEntity(typeHint, slug, title, row.destination);
      if (!e) return;
      const k = e.type + ':' + e.slug;
      if (!bySlug.has(k)) bySlug.set(k, { entity: e, days: [] });
      if (day > 0 && !bySlug.get(k).days.includes(day)) bySlug.get(k).days.push(day);
    };

    if (hotel && (hotel.title || hotel.slug)) await add('hotel', hotel.slug || '', hotel.title || '', 0);
    for (const day of days) {
      for (const act of day.activities || []) {
        await add(act.entity_type || 'custom', act.slug || '', act.title || '', parseInt(day.day_number) || 0);
      }
    }
    return { entities: [...bySlug.values()].map(({ entity, days }) => ({ ...entity, days, meta: undefined, content: undefined })) };
  }

  private async resolveEntity(typeHint: string, slug: string, title: string, city?: string): Promise<WpEntity | null> {
    const all = ['hotel', 'restaurant', 'destination', 'airport', 'hospital'];
    const types = typeHint && typeHint !== 'custom' && all.includes(typeHint) ? [typeHint] : all;
    if (slug) {
      if (types.includes('hotel')) {
        const h = await this.prisma.hotel.findUnique({ where: { slug } });
        if (h && h.publishStatus === 'PUBLISHED') return this.chat.hotelEntity(h);
      }
      if (typeHint === 'tour') {
        const t = await this.prisma.tour.findUnique({ where: { slug } });
        if (t) return { type: 'tour', slug: t.slug, title: t.title, url: `/tours/${t.slug}`, image: null, stars: 0, rating: 0, lat: null, lng: null, days: [], excerpt: trimWords(t.shortDescription || t.description || '', 32) };
      }
      for (const t of types.filter((x) => x !== 'hotel')) {
        const e = await this.wp.bySlug(t, slug);
        if (e) return e;
      }
    }
    if (!title) return null;
    const pool = await this.wp.searchPosts(types.filter((x) => x !== 'hotel'), title, 20);
    if (types.includes('hotel')) {
      const hotelTerm = title.split(/\s+/).filter((w) => w.length > 2 && !['هتل', 'رستوران', 'کافه', 'اقامتگاه'].includes(w)).sort((a, b) => b.length - a.length)[0] || title;
      const hs = await this.prisma.hotel.findMany({ where: { publishStatus: 'PUBLISHED', name: { contains: hotelTerm, mode: 'insensitive' } }, take: 20 });
      pool.push(...hs.map((h) => this.chat.hotelEntity(h)));
    }
    /* ✅ گارد شهر + نام‌های معادل فارسی/انگلیسی */
    if (city) {
      const CITY_ALIASES: Record<string, string> = {
        istanbul: 'استانبول', dubai: 'دبی', ankara: 'آنکارا', antalya: 'آنتالیا',
        izmir: 'ازمیر', tbilisi: 'تفلیس', batumi: 'باتومی', baku: 'باکو',
        yerevan: 'ایروان', doha: 'دوحه', muscat: 'مسقط', bangkok: 'بانکوک',
        phuket: 'پوکت', pattaya: 'پاتایا', singapore: 'سنگاپور',
        'kuala lumpur': 'کوالالامپور', paris: 'پاریس', london: 'لندن',
        rome: 'رم', milan: 'میلان', madrid: 'مادرید', barcelona: 'بارسلون',
        athens: 'آتن', vienna: 'وین', berlin: 'برلین', amsterdam: 'آمستردام',
        tehran: 'تهران', mashhad: 'مشهد', shiraz: 'شیراز', isfahan: 'اصفهان',
        tabriz: 'تبریز', kish: 'کیش', qeshm: 'قشم', yazd: 'یزد',
      };
      const norm = (v: string) => {
        const s = String(v || '').trim().toLowerCase();
        return CITY_ALIASES[s] || s;
      };
      const c = norm(city);
      const inCity = pool.filter((e) => {
        const ec = norm(e.meta?._geo_city || '');
        return !ec || ec.includes(c) || c.includes(ec);
      });
      if (inCity.length) pool.splice(0, pool.length, ...inCity);
    }
    let best: WpEntity | null = null, bestSim = 0;
    for (const e of pool) {
      const sim = titleSimilarity(title, e.title);
      if (sim > bestSim) { bestSim = sim; best = e; }
    }
    return bestSim >= 0.5 ? best : null;
  }

  async history(ctx: AiCtx, sessionId?: string) {
    const where: any = ctx.userId ? { userId: ctx.userId, status: 'completed' } : { sessionId: sessionId || ctx.sessionId, status: 'completed' };
    const rows = await this.prisma.aiTripPlan.findMany({ where, orderBy: { createdAt: 'desc' }, take: 50 });
    return { plans: rows.map((r) => this.format(r)), count: rows.length };
  }

  async deletePlan(planId: number, ctx: AiCtx) {
    const row = await this.prisma.aiTripPlan.findUnique({ where: { id: planId } });
    if (!row) throw new NotFoundException({ message: 'یافت نشد' });
    const isOwner = (ctx.userId && row.userId === ctx.userId) || (!row.userId && row.sessionId === ctx.sessionId);
    if (!isOwner) throw new HttpException({ message: 'دسترسی غیرمجاز' }, 403);
    await this.prisma.aiTripPlan.delete({ where: { id: planId } });
    return { success: true };
  }

  /** فرمت پاسخ دقیقاً مطابق format_db_plan پلاگین و تایپ TripPlan فرانت */
  format(row: any) {
    return {
      id: row.id, status: row.status, attempts: row.attempts,
      title: row.tripTitle, summary: row.tripSummary,
      days: row.daysPlan || [], tips: row.tips || [],
      total_budget_min: row.totalBudgetMin ?? null, total_budget_max: row.totalBudgetMax ?? null,
      currency: row.currency || 'USD', recommended_hotel: row.recommendedHotel ?? null,
      input: { destination: row.destination, country: row.country, days: row.days, budget_level: row.budgetLevel, interests: row.interests || [], travelers: row.travelers, start_date: row.startDate },
      meta: { model_used: row.modelUsed, tokens_used: row.tokensUsed, generation_time_ms: row.generationTimeMs, created_at: row.createdAt?.toISOString?.() || row.createdAt, view_count: row.viewCount, error_message: row.errorMessage ?? null },
    };
  }
}
