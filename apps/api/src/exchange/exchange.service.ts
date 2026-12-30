import { BadRequestException, Inject, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../redis/redis.module';
import { SettingsService } from '../settings/settings.service';
import { decryptSecret } from '../common/crypto.util';
import { CURRENCY_CATALOG } from './currencies';
import { normalizeUnit, unitLabel, rialTo, moneyPayload, type MoneyUnit } from '../common/money';
import { getProvider, PROVIDER_LIST } from './providers';
import type { ExchangeProviderAdapter } from './providers/types';

const PUBLIC_CACHE_KEY = 'exchange:public:v2';
const LAST_FETCH_KEY = 'exchange:last_fetch';
const LOCK_KEY = 'exchange:fetch:lock';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface ChainEntry { adapter: ExchangeProviderAdapter; key: string; baseUrl: string; role: 'primary' | 'fallback' }

@Injectable()
export class ExchangeService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ExchangeService.name);
  private timer?: ReturnType<typeof setInterval>;
  private memLastFetch = 0; private memFail = 0; private memCooldown = 0; private memActive = '';

  constructor(private prisma: PrismaService, @Inject(REDIS) private redis: Redis, private settings: SettingsService) {}

  async onModuleInit() {
    await this.seedCatalog().catch((e) => this.logger.warn('seedCatalog: ' + e?.message));
    this.timer = setInterval(() => this.tick().catch((e) => this.logger.warn('exchange tick: ' + e?.message)), 60_000);
    setTimeout(() => this.tick().catch(() => {}), 5_000);
  }
  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }

  private async rGet(k: string) { try { return await this.redis.get(k); } catch { return null; } }
  private async rSet(k: string, v: string, ex?: number) { try { ex ? await this.redis.set(k, v, 'EX', ex) : await this.redis.set(k, v); } catch {} }
  private async rDel(k: string) { try { await this.redis.del(k); } catch {} }
  private async getFail() { const v = await this.rGet('exchange:pf:failcount'); return v ? Number(v) : this.memFail; }
  private async setFail(n: number) { this.memFail = n; await this.rSet('exchange:pf:failcount', String(n)); }
  private async getCooldown() { const v = await this.rGet('exchange:pf:cooldown'); return v ? Number(v) : this.memCooldown; }
  private async setCooldown(ts: number) { this.memCooldown = ts; await this.rSet('exchange:pf:cooldown', String(ts)); }
  private async getActive() { return (await this.rGet('exchange:pf:active')) || this.memActive || ''; }
  private async setActive(code: string) { this.memActive = code; await this.rSet('exchange:pf:active', code); }

  async getDisplayUnit(): Promise<MoneyUnit> {
    const g: any = await this.settings.getGroup('general');
    return normalizeUnit(g?.currency);
  }
  async convertToRial(amount: number, currency: string): Promise<number | null> {
    if (!Number.isFinite(amount)) return null;
    const cur = String(currency || '').toUpperCase();
    if (['IRT','TOMAN','TMN'].includes(cur)) return Math.round(amount * 10);
    if (cur === 'IRR') return Math.round(amount);
    const row = await this.prisma.currencyRate.findUnique({ where: { code: cur } });
    if (!row || !row.isEnabled || row.priceRial <= 0) return null;
    const cfg: any = await this.settings.getGroup('exchange');
    return Math.round(amount * row.priceRial * (1 + (Number(cfg.margin_percent) || 0) / 100));
  }
  async convertForDisplay(amount: number, currency: string) {
    return moneyPayload(await this.convertToRial(amount, currency), await this.getDisplayUnit());
  }
  private async seedCatalog() {
    for (const c of CURRENCY_CATALOG) {
      await this.prisma.currencyRate.upsert({ where: { code: c.code }, create: { code: c.code, nameFa: c.nameFa, symbol: c.symbols[0], sortOrder: c.sortOrder }, update: {} });
    }
  }

  /* ═══ زنجیره پروایدرها: اول نوسان، بعد ارزدیجیتال ═══ */
  private buildChain(cfg: any): ChainEntry[] {
    const mk = (code: string, role: 'primary' | 'fallback'): ChainEntry | null => {
      if (!code) return null;
      const p = cfg.providers?.[code];
      const key = decryptSecret(p?.api_key_enc || '');
      if (!key) return null;
      const adapter = getProvider(code);
      return { adapter, key, baseUrl: p?.base_url || adapter.defaultBaseUrl, role };
    };
    const primaryCode = cfg.provider || 'navasan';
    const chain = [mk(primaryCode, 'primary')];
    if (cfg.fallback_provider && cfg.fallback_provider !== primaryCode) chain.push(mk(cfg.fallback_provider, 'fallback'));
    return chain.filter(Boolean) as ChainEntry[];
  }

  private async tick() {
    const cfg: any = await this.settings.getGroup('exchange');
    if (!cfg.enabled || !this.buildChain(cfg).length) return;
    const last = Number((await this.rGet(LAST_FETCH_KEY)) || this.memLastFetch || 0);
    if (Date.now() - last < (Number(cfg.refresh_minutes) || 10) * 60_000) return;
    let locked = false;
    try { locked = (await this.redis.set(LOCK_KEY, '1', 'EX', 120, 'NX')) === 'OK'; } catch { locked = true; }
    if (!locked) return;
    try { await this.fetchAndStore(); } catch (e: any) { this.logger.warn('auto fetch: ' + e?.message); }
  }

  private async fetchOne(entry: ChainEntry, cfg: any): Promise<number> {
    const req = entry.adapter.buildRequest(entry.baseUrl, entry.key, CURRENCY_CATALOG);
    const res = await fetch(req.url, { headers: { 'User-Agent': UA, Accept: 'application/json, text/plain, */*', ...(req.headers || {}) }, signal: AbortSignal.timeout(30_000) });
    const data: any = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error?.message || data?.message_error || data?.message || `HTTP ${res.status}`);
    const items = entry.adapter.parse(data);
    if (!items.length) throw new Error('پاسخ پروایدر فاقد لیست ارز است');
    const divisors = cfg.unit_divisors || {};
    let count = 0;
    for (const c of CURRENCY_CATALOG) {
      const item = items.find((x) => c.symbols.includes(x.symbol.toUpperCase())) || items.find((x) => x.name && x.name.trim() === c.matchName);
      if (!item) continue;
      const divisor = Number(divisors[c.code] ?? c.divisor ?? 1) || 1;
      const priceRial = (item.priceToman / divisor) * 10;
      if (!Number.isFinite(priceRial) || priceRial <= 0) continue;
      const existing = await this.prisma.currencyRate.findUnique({ where: { code: c.code } });
      if (existing?.isManual) continue;
      const ts = Number(item.timeUnix);
      const providerUpdatedAt = Number.isFinite(ts) && ts > 0 ? new Date(ts > 1e12 ? ts : ts * 1000) : null;
      const patch = { symbol: item.symbol, priceRial, changePercent: item.changePercent ?? null, providerDate: item.date ?? null, providerTime: item.time ?? null, providerUpdatedAt, fetchedAt: new Date(), source: entry.adapter.code };
      await this.prisma.currencyRate.upsert({ where: { code: c.code }, create: { code: c.code, nameFa: c.nameFa, sortOrder: c.sortOrder, ...patch }, update: patch });
      count++;
    }
    if (!count) throw new Error('هیچ‌کدام از ارزهای کاتالوگ در پاسخ پروایدر نبود');
    return count;
  }

  /* ═══ دریافت با Failover خودکار ═══ */
  async fetchAndStore() {
    const cfg: any = await this.settings.getGroup('exchange');
    const chain = this.buildChain(cfg);
    if (!chain.length) throw new BadRequestException('هیچ کلید API برای صرافی تنظیم نشده است');
    const failoverOn = cfg.failover?.enabled !== false;
    const primary = chain.find((c) => c.role === 'primary');
    const fallback = chain.find((c) => c.role === 'fallback');
    let order = chain;
    if (failoverOn && primary && fallback && Date.now() < (await this.getCooldown())) order = [fallback, primary];
    const t0 = Date.now();
    let lastErr = '';
    for (const entry of order) {
      try {
        const itemsCount = await this.fetchOne(entry, cfg);
        if (entry.role === 'primary') { await this.setFail(0); await this.setCooldown(0); }
        await this.setActive(entry.adapter.code);
        await this.prisma.exchangeSyncLog.create({ data: { provider: entry.adapter.code, status: 'SUCCESS', itemsCount, durationMs: Date.now() - t0 } });
        this.memLastFetch = Date.now();
        await this.rSet(LAST_FETCH_KEY, String(Date.now()));
        await this.rDel(PUBLIC_CACHE_KEY);
        this.logger.log(`💱 exchange[${entry.adapter.code}]${entry.role === 'fallback' ? ' (fallback)' : ''}: ${itemsCount} rates`);
        return { success: true, provider: entry.adapter.code, fallback_used: entry.role === 'fallback', items_count: itemsCount, duration_ms: Date.now() - t0 };
      } catch (e: any) {
        lastErr = String(e?.message || e);
        await this.prisma.exchangeSyncLog.create({ data: { provider: entry.adapter.code, status: 'FAILED', error: lastErr.slice(0, 500), durationMs: Date.now() - t0 } }).catch(() => {});
        this.logger.warn(`exchange[${entry.adapter.code}] failed: ${lastErr}`);
        if (entry.role === 'primary') {
          const fc = (await this.getFail()) + 1;
          await this.setFail(fc);
          const max = Number(cfg.failover?.max_primary_failures) || 2;
          if (failoverOn && fallback && fc >= max) {
            const cd = (Number(cfg.failover?.cooldown_minutes) || 30) * 60_000;
            await this.setCooldown(Date.now() + cd);
            this.logger.warn(`primary cooldown ${cd / 60_000}m after ${fc} failures`);
          }
        }
      }
    }
    this.memLastFetch = Date.now();
    await this.rSet(LAST_FETCH_KEY, String(Date.now()));
    throw new BadRequestException(`همه پروایدرها ناموفق بودند: ${lastErr}`);
  }

  async getPublicRates() {
    const cached = await this.rGet(PUBLIC_CACHE_KEY);
    if (cached) { try { return JSON.parse(cached); } catch {} }
    const cfg: any = await this.settings.getGroup('exchange');
    const rows = await this.prisma.currencyRate.findMany({ where: { isEnabled: true, priceRial: { gt: 0 } }, orderBy: { sortOrder: 'asc' } });
    const payload = {
      unit: 'rial', margin_percent: Number(cfg.margin_percent) || 0, stale_minutes: Number(cfg.stale_minutes) || 180,
      updated_at: rows.map((r) => r.fetchedAt).filter(Boolean).sort().pop() ?? null,
      rates: rows.map((r) => ({ code: r.code, name_fa: r.nameFa, price_rial: r.priceRial, price_toman: r.priceRial / 10, change_percent: r.changePercent, provider_date: r.providerDate, provider_time: r.providerTime, updated_at: r.providerUpdatedAt ?? r.fetchedAt, fetched_at: r.fetchedAt, source: r.source, is_manual: r.isManual })),
    };
    await this.rSet(PUBLIC_CACHE_KEY, JSON.stringify(payload), 60);
    return payload;
  }

  async convertToToman(amount: number, currency: string): Promise<number | null> {
    if (!Number.isFinite(amount)) return null;
    const cur = String(currency || '').toUpperCase();
    if (['IRT', 'TOMAN', 'TMN'].includes(cur)) return Math.round(amount);
    if (cur === 'IRR') return Math.round(amount / 10);
    const row = await this.prisma.currencyRate.findUnique({ where: { code: cur } });
    if (!row || !row.isEnabled || row.priceRial <= 0) return null;
    const cfg: any = await this.settings.getGroup('exchange');
    return Math.round(amount * (row.priceRial / 10) * (1 + (Number(cfg.margin_percent) || 0) / 100));
  }

  async getAdminRates() {
    const rates = await this.prisma.currencyRate.findMany({ orderBy: { sortOrder: 'asc' } });
    const lastSync = await this.prisma.exchangeSyncLog.findFirst({ orderBy: { createdAt: 'desc' } });
    return { rates, last_sync: lastSync, last_fetch_at: this.memLastFetch ? new Date(this.memLastFetch).toISOString() : null };
  }

  async getStatus() {
    const cfg: any = await this.settings.getGroup('exchange');
    const cd = await this.getCooldown();
    const codes = [cfg.provider || 'navasan', cfg.fallback_provider].filter(Boolean);
    const providers: any = {};
    for (const code of codes) {
      const ok = await this.prisma.exchangeSyncLog.findFirst({ where: { provider: code, status: 'SUCCESS' }, orderBy: { createdAt: 'desc' } });
      const fail = await this.prisma.exchangeSyncLog.findFirst({ where: { provider: code, status: 'FAILED' }, orderBy: { createdAt: 'desc' } });
      providers[code] = {
        has_key: !!cfg.providers?.[code]?.api_key_enc,
        last_success_at: ok?.createdAt || null,
        last_error: fail && (!ok || fail.createdAt > ok.createdAt) ? fail.error : null,
        last_error_at: fail?.createdAt || null,
      };
    }
    return {
      primary: cfg.provider || 'navasan', fallback: cfg.fallback_provider || null,
      failover_enabled: cfg.failover?.enabled !== false,
      active_provider: (await this.getActive()) || null,
      primary_fail_count: await this.getFail(),
      cooldown_until: cd > Date.now() ? new Date(cd).toISOString() : null,
      cooldown_remaining_minutes: cd > Date.now() ? Math.ceil((cd - Date.now()) / 60_000) : 0,
      providers,
    };
  }

  async patchRate(code: string, body: any, adminId: string, ip?: string) {
    const row = await this.prisma.currencyRate.findUnique({ where: { code: code.toUpperCase() } });
    if (!row) throw new NotFoundException('ارز یافت نشد');
    const data: any = {};
    if (body.clear_manual === true) { data.isManual = false; data.source = getProvider((await this.settings.getGroup<any>('exchange')).provider).code; }
    if (body.manual_rial !== undefined && body.manual_rial !== null && body.manual_rial !== '') {
      const v = Number(body.manual_rial);
      if (!Number.isFinite(v) || v <= 0) throw new BadRequestException('نرخ ریالی نامعتبر است');
      data.priceRial = v; data.isManual = true; data.source = 'manual'; data.fetchedAt = new Date();
    }
    if (typeof body.is_enabled === 'boolean') data.isEnabled = body.is_enabled;
    if (body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))) data.sortOrder = Number(body.sort_order);
    const updated = await this.prisma.currencyRate.update({ where: { id: row.id }, data });
    await this.rDel(PUBLIC_CACHE_KEY);
    await this.prisma.adminActivityLog.create({ data: { adminId, action: 'exchange.rate_update', entityType: 'currency_rate', entityId: row.code, metadata: { fields: Object.keys(data) }, ip: ip || null } }).catch(() => {});
    return updated;
  }

  async getLogs() { return { logs: await this.prisma.exchangeSyncLog.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }) }; }
  getProviders() { return { providers: PROVIDER_LIST }; }

  async testConnection(providerCode?: string, apiKey?: string, baseUrl?: string) {
    const cfg: any = await this.settings.getGroup('exchange');
    const code = providerCode || cfg.provider || 'navasan';
    const adapter = getProvider(code);
    const stored = cfg.providers?.[code];
    const key = (apiKey || '').trim() || decryptSecret(stored?.api_key_enc || '');
    if (!key) return { success: false, message: 'کلید API وارد نشده است' };
    const base = (baseUrl || stored?.base_url || adapter.defaultBaseUrl).trim();
    try {
      const req = adapter.buildRequest(base, key, CURRENCY_CATALOG);
      const res = await fetch(req.url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...(req.headers || {}) }, signal: AbortSignal.timeout(30_000) });
      const data: any = await res.json().catch(() => null);
      if (!res.ok) { const msg = data?.error?.message || data?.message_error || data?.message || `HTTP ${res.status}`; await this.prisma.exchangeSyncLog.create({ data: { provider: code, status: 'FAILED', error: String(msg).slice(0, 500), durationMs: 0 } }).catch(() => {}); return { success: false, message: msg, http_status: res.status }; }
      const items = adapter.parse(data);
      const credits = res.headers.get('x-credits-remaining');
      await this.prisma.exchangeSyncLog.create({ data: { provider: code, status: 'SUCCESS', itemsCount: items.length, durationMs: 0 } }).catch(() => {});
      return { success: true, provider: code, message: `اتصال موفق ✅ [${adapter.label}] — ${items.length} نرخ دریافت شد${credits ? ` (اعتبار باقی‌مانده: ${credits})` : ''}`, currency_count: items.length, sample: items.slice(0, 3).map((x) => ({ symbol: x.symbol, name: x.name, price_toman: x.priceToman })) };
    } catch (e: any) {
      await this.prisma.exchangeSyncLog.create({ data: { provider: code, status: 'FAILED', error: String(e?.message || 'خطای شبکه').slice(0, 500), durationMs: 0 } }).catch(() => {});
      return { success: false, message: e?.message || 'خطای شبکه' };
    }
  }
}
