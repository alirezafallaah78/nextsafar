import { forwardRef, HttpException, Inject, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../redis/redis.module';
import Redis from 'ioredis';
import { SettingsService } from '../settings/settings.service';
import { ProviderChainService } from './provider-chain.service';
import { WpContentService, WpEntity, stripTags, trimWords } from './wp-content.service';
import { TripPlannerService } from './trip-planner.service';
import { fill } from '../settings/defaults';
import { INTENT_SCHEMA, ANSWER_SCHEMA, DESCRIPTION_SCHEMA, REAL_WORLD_SCHEMA } from './schemas';
import * as crypto from 'crypto';

export interface AiCtx { userId?: string; sessionId: string; ip: string; }
const TYPES = ['hotel', 'destination', 'restaurant', 'hospital', 'airport'];
const STOP_WORDS = ['بهم', 'به من', 'برام', 'برایم', 'لطفاً', 'لطفا', 'بگو', 'توضیح بده', 'معرفی کن', 'چطوره', 'چطوریه', 'چیه', 'را', 'رو', 'یه', 'یک', 'در', 'از', 'برای', 'بگو بهم', 'بگو به من'];

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  constructor(
    private prisma: PrismaService, @Inject(REDIS) private redis: Redis,
    private settings: SettingsService, private chain: ProviderChainService,
    private wp: WpContentService, @Inject(forwardRef(() => TripPlannerService)) private planner: TripPlannerService,
  ) {}

  /* ── محدودیت روزانه: مهمان → ثبت‌نام ── */
  private async chatLimit(ctx: AiCtx) {
    const ai: any = await this.settings.getGroup('ai');
    const isUser = !!ctx.userId;
    const max = isUser ? ai.limits.user_chat_daily : ai.limits.guest_chat_daily;
    const id = isUser ? 'u' + ctx.userId : 's' + ctx.sessionId;
    const day = new Date().toISOString().slice(0, 10);
    const key = `ai:chat:${id}:${day}`;
    const ipKey = `ai:chat:ip:${ctx.ip}:${day}`;
    try {
      const count = parseInt((await this.redis.get(key)) || '0');
      const ipCount = parseInt((await this.redis.get(ipKey)) || '0');
      if (count >= max || (!isUser && ipCount >= max * 3)) {
        const prompts: any = await this.settings.getGroup('ai_prompts');
        throw new HttpException(
          { message: isUser ? prompts.user_chat_limit : prompts.guest_chat_limit, code: isUser ? 'RATE_LIMIT_EXCEEDED' : 'SIGNUP_REQUIRED' },
          429,
        );
      }
      const v = await this.redis.incr(key); if (v === 1) await this.redis.expire(key, 86400);
      const v2 = await this.redis.incr(ipKey); if (v2 === 1) await this.redis.expire(ipKey, 86400);
    } catch (e) { if (e instanceof HttpException) throw e; }
  }

  /* ── quick_intent — پورت regexهای فارسی پلاگین ── */
  private cleanSubject(subject: string): string {
    let s = (subject || '').trim();
    const esc = STOP_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    s = s.replace(new RegExp(`[\\s]*(${esc})[\\s]*$`, 'u'), '');
    s = s.replace(new RegExp(`^(${esc})[\\s]*`, 'u'), '');
    return s.replace(/\s+/gu, ' ').trim();
  }

  private quickIntent(message: string): any | null {
    const msg = message.trim().toLowerCase();
    let m = msg.match(/درباره\s+(.+?)\s+(بهم|به من|برام|برایم)?\s*(بگو|توضیح\s*بده|چطوره|چطوریه|معرفی\s*کن|چیه|بگو بهم)/u);
    if (m) return { intent: 'recommend', subject: this.cleanSubject(m[1]), destination: '', kinds: [] };
    m = msg.match(/^(.+?)\s+(رو|را)?\s*(بگو|توضیح بده|معرفی کن|چطوره|چطوریه|بگو بهم)/u);
    if (m) {
      const subject = this.cleanSubject(m[1]);
      if (subject.length >= 3 && subject.length <= 50) return { intent: 'recommend', subject, destination: '', kinds: [] };
    }
    m = msg.match(/^(.+?)\s+(چیه|چطوره|چطوریه)\?*\s*$/u);
    if (m) {
      const subject = this.cleanSubject(m[1]);
      if (subject.length >= 3 && subject.length <= 50) return { intent: 'recommend', subject, destination: '', kinds: [] };
    }
    return null;
  }

  private extractSubject(message: string): string {
    const patterns = [
      /درباره\s+(.+?)\s+(بهم|به من|برام)?\s*(بگو|توضیح|معرفی)/u,
      /^(.+?)\s+(چطوره|چطوریه|چیه|رو بگو|را بگو)/u,
      /(هتل|رستوران|مقصد|فرودگاه|بیمارستان)\s+(.+)/u,
    ];
    for (const p of patterns) {
      const m = message.trim().match(p);
      if (m) return this.cleanSubject(m[1] || m[2] || '');
    }
    return '';
  }

  private flattenHistory(history: any[], limit = 6): string {
    const h = (history || []).slice(-limit);
    if (!h.length) return '';
    return 'تاریخچه گفتگو:\n' + h.map((m) => `${m.role === 'user' ? 'کاربر' : 'دستیار'}: ${String(m.content || '').slice(0, 300)}`).join('\n') + '\n';
  }

  /* ── جستجوی محتوای سایت: هتل‌ها از Node + بقیه از WP ── */
  private async nodeHotels(term: string, limit: number): Promise<WpEntity[]> {
    const rows = await this.prisma.hotel.findMany({
      where: {
        publishStatus: 'PUBLISHED', displayStatus: true,
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { nameEn: { contains: term, mode: 'insensitive' } },
          { city: { contains: term, mode: 'insensitive' } },
        ],
      },
      take: limit, orderBy: { rating: 'desc' },
    });
    return rows.map((h) => this.hotelEntity(h));
  }

  hotelEntity(h: any): WpEntity {
    const c: any = h.coordinates || {};
    const lat = parseFloat(c.lat ?? c.latitude ?? (Array.isArray(c) ? c[0] : NaN));
    const lng = parseFloat(c.lng ?? c.longitude ?? (Array.isArray(c) ? c[1] : NaN));
    return {
      type: 'hotel', id: h.id, slug: h.slug, title: h.name, url: `/hotels/${h.slug}`,
      image: h.featuredImage || null, stars: h.stars || 0, rating: h.rating || 0,
      lat: isNaN(lat) ? null : lat, lng: isNaN(lng) ? null : lng, days: [],
      excerpt: trimWords(h.shortDescription || h.fullContent || '', 32),
      content: trimWords(h.fullContent || h.shortDescription || '', 150),
      meta: { _geo_city: h.city, _geo_country: h.country, _hotel_amenities: Array.isArray(h.amenities) ? h.amenities.join('، ') : '' },
    };
  }

  private async findByTitle(subject: string, limit: number): Promise<WpEntity[]> {
    const [wp, node] = await Promise.all([this.wp.searchPosts(TYPES, subject, limit), this.nodeHotels(subject, limit)]);
    const seen = new Set<string>();
    return [...node, ...wp].filter((e) => { const k = e.type + ':' + e.slug; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, limit);
  }

  private async findByCity(dest: string, kinds: string[], limit: number): Promise<WpEntity[]> {
    const valid = kinds.filter((k) => TYPES.includes(k));
    const use = valid.length ? valid : ['hotel', 'destination'];
    const [wp, node] = await Promise.all([
      this.wp.cityPosts(use.filter((t) => t !== 'hotel'), dest, limit),
      use.includes('hotel') ? this.nodeHotels(dest, limit) : Promise.resolve([]),
    ]);
    return [...node, ...wp].slice(0, limit);
  }

  /* ── پاسخ سوال با context سایت ── */
  private async answerQuestion(message: string, intent: any, history: any[], posts: WpEntity[]): Promise<any> {
    const prompts: any = await this.settings.getGroup('ai_prompts');
    const q = intent?.question || message;
    let context = '';
    if (posts.length) {
      context = 'داده‌های واقعی سایت ما:\n' + posts.map((p) =>
        `- ${p.type}: «${p.title}» | ستاره: ${p.stars || '-'} | امتیاز: ${p.rating || '-'} | شهر: ${p.meta?._geo_city || '-'} | خلاصه: ${trimWords(p.content || p.excerpt, 40)}`,
      ).join('\n');
    } else {
      const found = await this.wp.searchPosts(['hotel', 'destination', 'restaurant', 'visa', 'travelguide'], q, 5);
      if (found.length) context = 'داده‌های واقعی سایت ما:\n' + found.map((p) => `- [${p.type}] «${p.title}» → ${p.url}`).join('\n');
    }
    const prompt = fill(prompts.answer, { context, history: this.flattenHistory(history), question: q });
    const res = await this.chain.generateJson(prompt, ANSWER_SCHEMA, { temperature: 0.4, maxTokens: 1024, timeoutMs: 45000 }, 'chat');
    return res.success ? res.data : { text: '', suggestions: [] };
  }

  private manualDescription(e: WpEntity): string {
    const labels: any = { hotel: 'هتل', destination: 'جاذبه گردشگری', restaurant: 'رستوران', hospital: 'بیمارستان', airport: 'فرودگاه' };
    const parts = [`🏨 «${e.title}»` + (e.meta?._geo_city ? ` در ${e.meta._geo_city}` : '')];
    const meta: string[] = [];
    if (e.stars) meta.push(`⭐ ${e.stars} ستاره`);
    if (e.rating) meta.push(`📊 امتیاز ${e.rating}`);
    if (meta.length) parts.push(meta.join(' | '));
    if (e.meta?._hotel_amenities) parts.push(`🛎️ امکانات: ${e.meta._hotel_amenities}`);
    if (e.content || e.excerpt) parts.push('\n' + (e.content || e.excerpt));
    if (e.meta?._geo_address) parts.push(`📍 آدرس: ${e.meta._geo_address}`);
    parts.push(`\n✨ این ${labels[e.type] || 'مکان'} رو حتماً در لیست سفرت قرار بده!`);
    return parts.join('\n');
  }

  private async entityDescription(e: WpEntity, subject: string): Promise<string> {
    const prompts: any = await this.settings.getGroup('ai_prompts');
    const prompt = fill(prompts.entity_description, { subject, info: this.wp.richInfo(e) });
    const res = await this.chain.generateJson(prompt, DESCRIPTION_SCHEMA, { temperature: 0.7, maxTokens: 800, timeoutMs: 45000 }, 'chat');
    return res.success && res.data?.description ? String(res.data.description).trim() : '';
  }

  private async realWorldSuggestions(dest: string, kinds: string[], count: number): Promise<any[]> {
    if (!dest || count < 1) return [];
    const fa: any = { hotel: 'هتل', destination: 'جاذبه دیدنی', restaurant: 'رستوران', hospital: 'بیمارستان', airport: 'فرودگاه' };
    const prompts: any = await this.settings.getGroup('ai_prompts');
    const prompt = fill(prompts.real_world, { destination: dest, count, kinds: kinds.map((k) => fa[k] || k).join('، ') });
    const res = await this.chain.generateJson(prompt, REAL_WORLD_SCHEMA, { temperature: 0.3, maxTokens: 512, timeoutMs: 30000 }, 'chat');
    return res.success ? (res.data?.items || []).slice(0, count) : [];
  }

  /* ── handle_recommend — پورت سه‌حالته پلاگین ── */
  private async handleRecommend(intent: any, posts: WpEntity[]): Promise<any> {
    const dest = intent.destination || '';
    const subject = intent.subject || '';
    let kinds = (intent.kinds || []).filter((k: string) => TYPES.includes(k));
    if (!kinds.length) kinds = ['hotel', 'destination'];

    if (subject && posts.length) {
      const desc = (await this.entityDescription(posts[0], subject)) || this.manualDescription(posts[0]);
      return {
        type: 'answer',
        text: desc + '\n📌 جزئیات کامل، تصاویر و موقعیتش روی نقشه رو سمت راست می‌بینی 🗺️',
        suggestions: [`برنامه ۳ روزه ${dest}`, `هتل‌های مشابه ${subject}`, `رستوران‌های خوب ${dest}`],
        entities: posts, panel_title: subject,
      };
    }
    if (subject && !posts.length) {
      const ans = await this.answerQuestion(`درباره ${subject} توضیح بده`, { question: `درباره ${subject} توضیح بده` }, [], []);
      return {
        type: 'answer',
        text: (ans.text || `اطلاعات دقیقی درباره «${subject}» ندارم.`) + '\n(این مکان در سایت ما صفحه اختصاصی ندارد.)',
        suggestions: ans.suggestions?.length ? ans.suggestions : [`هتل‌های خوب ${dest || subject}`, `برنامه ۳ روزه ${dest || subject}`],
      };
    }
    const emoji: any = { hotel: '🏨', destination: '📍', restaurant: '🍽️', hospital: '🏥', airport: '✈️' };
    const lines = posts.map((e) => {
      const meta: string[] = [];
      if (e.stars) meta.push(`${e.stars} ستاره`);
      if (e.rating) meta.push(`امتیاز ${e.rating}`);
      if (e.meta?._geo_city) meta.push(e.meta._geo_city);
      return `${emoji[e.type] || '•'} ${e.title}` + (meta.length ? ` (${meta.join('، ')})` : '');
    });
    let extra: any[] = [];
    if (dest && posts.length < 4) extra = await this.realWorldSuggestions(dest, kinds, 4 - posts.length);
    if (!posts.length && !extra.length) {
      const prompts: any = await this.settings.getGroup('ai_prompts');
      return { type: 'answer', text: `متأسفانه هنوز پستی برای «${dest}» در سایت نداریم؛ ولی می‌تونم برات برنامه سفر روزبه‌روز بچینم 🙂`, suggestions: prompts.default_suggestions };
    }
    let text = '';
    if (lines.length) text += 'عالی! این‌ها رو از بین پست‌های خودمون برات جدا کردم:\n' + lines.join('\n');
    if (extra.length) {
      text += (text ? '\n' : '') + '🌐 چند پیشنهاد واقعی دیگر:\n';
      for (const it of extra) text += `• ${it.name || ''}${it.area ? ` (${it.area})` : ''}${it.reason ? ` — ${it.reason}` : ''}\n`;
    }
    text += '\nاگر خواستی برنامه روزبه‌روز کامل هم بچینم، بگو 🗺️';
    return { type: 'answer', text, suggestions: [`برنامه ۳ روزه ${dest}`, `رستوران‌های خوب ${dest}`], entities: posts, panel_title: `پیشنهادهای ${dest}` };
  }

  /* ═══ ورودی اصلی چت ═══ */
  async chat(message: string, history: any[], ctx: AiCtx): Promise<any> {
    const prompts: any = await this.settings.getGroup('ai_prompts');
    const ai: any = await this.settings.getGroup('ai');
    if (!message || message.trim().length < 2) throw new HttpException({ message: 'پیام خالی است' }, 400);
    if (message.length > (ai.limits.max_message_chars || 2000)) throw new HttpException({ message: 'پیام بیش از حد طولانی است' }, 400);
    await this.chatLimit(ctx);

    /* کش پاسخ برای سوال‌های تکراری بدون تاریخچه */
    const cacheKey = 'ai:ans:' + crypto.createHash('sha1').update(message.trim().toLowerCase()).digest('hex');
    if (!history?.length) {
      try {
        const hit = await this.redis.get(cacheKey);
        if (hit) return JSON.parse(hit);
      } catch {}
    }

    let intent = this.quickIntent(message);
    if (!intent) {
      const prompt = fill(prompts.intent, { history: this.flattenHistory(history), message });
      const res = await this.chain.generateJson(prompt, INTENT_SCHEMA, { temperature: 0.2, maxTokens: 512, timeoutMs: 30000 }, 'chat');
      intent = res.success ? res.data : null;
    }
    if (!intent) {
      return { type: 'answer', text: prompts.unavailable, suggestions: prompts.default_suggestions };
    }

    let subject = String(intent.subject || '').trim();
    const dest = String(intent.destination || '').trim();
    if (!subject) subject = this.extractSubject(message);

    let posts: WpEntity[] = [];
    if (['recommend', 'question'].includes(intent.intent)) {
      if (subject) posts = await this.findByTitle(subject, 4);
      if (!posts.length && dest) posts = await this.findByCity(dest, intent.kinds || [], 8);
    }

    let out: any;
    if (intent.intent === 'recommend') {
      out = await this.handleRecommend({ ...intent, subject, destination: dest }, posts);
    } else if (intent.intent === 'plan' && dest) {
      const input = {
        destination: dest,
        country: intent.country || null,
        days: Math.min(14, Math.max(2, parseInt(intent.days) || 3)),
        budget_level: ['economy', 'medium', 'luxury'].includes(intent.budget_level) ? intent.budget_level : 'medium',
        interests: (intent.interests || []).map(String),
        travelers: Math.min(20, Math.max(1, parseInt(intent.travelers) || 2)),
        start_date: intent.start_date || null,
      };
      const created = await this.planner.create(input, ctx);
      out = created.cached
        ? { type: 'plan', plan_id: created.plan_id, text: prompts.cached_ack, input, cached: true }
        : { type: 'plan', plan_id: created.plan_id, text: fill(prompts.plan_ack, { destination: dest, days: input.days }), input };
    } else {
      const ans = await this.answerQuestion(message, intent, history, posts);
      out = { type: 'answer', text: ans.text || 'الان نمی‌تونم جواب بدم؛ دوباره تلاش کن.', suggestions: ans.suggestions || [] };
      if (posts.length) {
        out.entities = posts;
        out.panel_title = subject || `مرتبط با ${dest}`;
      }
    }

    if (!history?.length && out.type === 'answer' && out.text) {
      try { await this.redis.set(cacheKey, JSON.stringify(out), 'EX', (ai.features.answer_cache_hours || 6) * 3600); } catch {}
    }
    return out;
  }
}
