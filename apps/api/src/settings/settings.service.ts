import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../redis/redis.module';
import Redis from 'ioredis';
import { DEFAULT_AI, DEFAULT_MAPS, DEFAULT_PROMPTS, envKeys } from './defaults';
import { decryptSecret, encryptSecret, maskSecret } from '../common/crypto.util';

const GROUPS: Record<string, any> = { ai: DEFAULT_AI, ai_prompts: DEFAULT_PROMPTS, maps: DEFAULT_MAPS };

function deepMerge(base: any, extra: any): any {
  if (Array.isArray(base) || Array.isArray(extra)) return extra ?? base;
  if (typeof base === 'object' && base && typeof extra === 'object' && extra) {
    const out = { ...base };
    for (const k of Object.keys(extra)) out[k] = deepMerge(base[k], extra[k]);
    return out;
  }
  return extra === undefined ? base : extra;
}

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);
  private cache = new Map<string, { ts: number; val: any }>();
  private TTL = 30_000;

  constructor(private prisma: PrismaService, @Inject(REDIS) private redis: Redis) {}

  async getGroup<T = any>(key: string): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.ts < this.TTL) return hit.val;
    const defaults = GROUPS[key];
    if (!defaults) throw new NotFoundException('گروه تنظیمات نامعتبر: ' + key);
    const row = await this.prisma.setting.findUnique({ where: { key } });
    let val = deepMerge(defaults, row?.value ?? {});
    if (key === 'ai' && (!val.keys || val.keys.length === 0)) val = { ...val, keys: envKeys() };
    if (key === 'maps' && !val.access_token && process.env.JAWG_ACCESS_TOKEN)
      val = { ...val, access_token: process.env.JAWG_ACCESS_TOKEN };
    this.cache.set(key, { ts: Date.now(), val });
    return val;
  }

  /** کانفیگ داخلی AI با کلیدهای رمزگشایی‌شده — هرگز به کلاینت نرود */
  async getAiConfig() {
    const ai: any = await this.getGroup('ai');
    return { ...ai, keys: (ai.keys || []).map((k: any) => ({ ...k, api_key: decryptSecret(k.api_key_enc || k.api_key || '') })) };
  }

  async getForAdmin(key: string) {
    const val: any = await this.getGroup(key);
    if (key === 'ai') {
      return { ...val, keys: (val.keys || []).map((k: any) => {
        const { api_key_enc, api_key, ...rest } = k;
        return { ...rest, api_key_masked: maskSecret(api_key_enc || api_key || ''), has_key: !!(api_key_enc || api_key) };
      }) };
    }
    return val;
  }

  async setGroup(key: string, patch: any, adminId: string, ip?: string) {
    if (!GROUPS[key]) throw new NotFoundException('گروه تنظیمات نامعتبر');
    const current: any = await this.getGroup(key);
    let next = deepMerge(current, patch);
    if (key === 'ai' && patch.keys) {
      next.keys = patch.keys.map((k: any, i: number) => {
        const old = (current.keys || []).find((x: any) => x.id === k.id);
        const enc = k.api_key && !k.api_key.includes('…') ? encryptSecret(k.api_key) : (old?.api_key_enc || '');
        const { api_key, api_key_masked, has_key, ...rest } = k;
        return { id: k.id || 'k' + (i + 1), label: k.label || 'کلید ' + (i + 1), rpm: k.rpm ?? 12, rpd: k.rpd ?? 450, weight: k.weight ?? 1, enabled: k.enabled !== false, ...rest, api_key_enc: enc };
      });
    }
    await this.prisma.setting.upsert({
      where: { key },
      create: { key, value: next, type: 'json' },
      update: { value: next },
    });
    this.cache.delete(key);
    await this.prisma.adminActivityLog.create({
      data: { adminId, action: 'settings.update', entityType: 'setting', entityId: key, metadata: { fields: Object.keys(patch || {}) }, ip: ip || null },
    }).catch(() => {});
    return this.getForAdmin(key);
  }

  async testKey(id: string) {
    const ai = await this.getAiConfig();
    const k = (ai.keys || []).find((x: any) => x.id === id);
    if (!k) throw new NotFoundException('کلید یافت نشد');
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(k.api_key)}`, { signal: AbortSignal.timeout(15000) });
      const data: any = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, message: data?.error?.message || `HTTP ${res.status}` };
      return { success: true, message: 'اتصال موفق ✅', models: (data.models || []).length };
    } catch (e: any) {
      return { success: false, message: e.message };
    }
  }
}
