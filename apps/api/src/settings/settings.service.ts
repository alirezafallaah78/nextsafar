import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../redis/redis.module';
import Redis from 'ioredis';
import { DEFAULT_AI, DEFAULT_AUTH, DEFAULT_EMAIL, DEFAULT_EXCHANGE, DEFAULT_GENERAL, DEFAULT_MAPS, DEFAULT_PAYMENT, DEFAULT_PROMPTS, DEFAULT_SEO, DEFAULT_SMS, envKeys } from './defaults';
import { decryptSecret, encryptSecret, maskSecret } from '../common/crypto.util';

const GROUPS: Record<string, any> = { ai: DEFAULT_AI, ai_prompts: DEFAULT_PROMPTS, maps: DEFAULT_MAPS, sms: DEFAULT_SMS, email: DEFAULT_EMAIL, auth: DEFAULT_AUTH, general: DEFAULT_GENERAL, seo: DEFAULT_SEO, payment: DEFAULT_PAYMENT, exchange: DEFAULT_EXCHANGE };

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
    if (key === 'exchange') {
      val.providers = val.providers || {};
      val.providers.navasan = val.providers.navasan || { api_key_enc: '', base_url: 'http://api.navasan.tech/latest/' };
      val.providers.arzdigital = val.providers.arzdigital || { api_key_enc: '', base_url: 'https://api.arzdigital.com/v1/prices' };
      if (!val.providers.navasan.api_key_enc && val.api_key_enc) val.providers.navasan.api_key_enc = val.api_key_enc;
      if (!val.providers.navasan.base_url && val.base_url) val.providers.navasan.base_url = val.base_url;
      if (!val.providers.navasan.api_key_enc && process.env.NAVASAN_API_KEY) val.providers.navasan.api_key_enc = encryptSecret(process.env.NAVASAN_API_KEY);
      if (!val.providers.arzdigital.api_key_enc && process.env.ARZDIGITAL_API_KEY) val.providers.arzdigital.api_key_enc = encryptSecret(process.env.ARZDIGITAL_API_KEY);
    }
    if (key === 'sms') {
      if (!val.kavenegar?.api_key_enc && process.env.KAVENEGAR_API_KEY) val = { ...val, kavenegar: { ...val.kavenegar, api_key_enc: encryptSecret(process.env.KAVENEGAR_API_KEY) } };
      if (!val.meli?.username && process.env.MELI_USERNAME) val = { ...val, meli: { ...val.meli, username: process.env.MELI_USERNAME } };
      if (!val.meli?.password_enc && process.env.MELI_PASSWORD) val = { ...val, meli: { ...val.meli, password_enc: encryptSecret(process.env.MELI_PASSWORD) } };
    }
    if (key === 'email') {
      if (!val.host && process.env.SMTP_HOST) val = { ...val, host: process.env.SMTP_HOST, port: parseInt(process.env.SMTP_PORT || '587'), username: process.env.SMTP_USER || '', password_enc: encryptSecret(process.env.SMTP_PASS || ''), from_email: process.env.SMTP_FROM || val.from_email };
    }
    if (key === 'auth') {
      if (!val.google?.client_id && process.env.GOOGLE_CLIENT_ID) val = { ...val, google: { enabled: true, client_id: process.env.GOOGLE_CLIENT_ID, client_secret_enc: encryptSecret(process.env.GOOGLE_CLIENT_SECRET || '') } };
    }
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
    if (key === 'sms') {
      return { ...val,
        kavenegar: { ...val.kavenegar, api_key_masked: maskSecret(val.kavenegar?.api_key_enc || ''), has_key: !!val.kavenegar?.api_key_enc, api_key_enc: undefined },
        meli: { ...val.meli, password_masked: maskSecret(val.meli?.password_enc || ''), has_password: !!val.meli?.password_enc, password_enc: undefined } };
    }
    if (key === 'email') {
      return { ...val, password_masked: maskSecret(val.password_enc || ''), has_password: !!val.password_enc, password_enc: undefined,
        mailgun: { ...val.mailgun, api_key_masked: maskSecret(val.mailgun?.api_key_enc || ''), has_key: !!val.mailgun?.api_key_enc, api_key_enc: undefined },
        sendgrid: { ...val.sendgrid, api_key_masked: maskSecret(val.sendgrid?.api_key_enc || ''), has_key: !!val.sendgrid?.api_key_enc, api_key_enc: undefined } };
    }
    if (key === 'auth') {
      return { ...val, google: { ...val.google, client_secret_masked: maskSecret(val.google?.client_secret_enc || ''), has_secret: !!val.google?.client_secret_enc, client_secret_enc: undefined } };
    }
    if (key === 'exchange') {
      const providers: any = {};
      for (const [code, p] of Object.entries<any>(val.providers || {})) {
        providers[code] = { ...p, api_key_masked: maskSecret(p?.api_key_enc || ''), has_key: !!p?.api_key_enc, api_key_enc: undefined };
      }
      return { ...val, providers, api_key_enc: undefined };
    }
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
    const keepEnc = (incoming: any, oldEnc: string) =>
      incoming && !String(incoming).includes('…') && incoming !== '' ? encryptSecret(String(incoming)) : (oldEnc || '');
    if (key === 'exchange') {
      next.providers = next.providers || {};
      for (const code of Object.keys(next.providers)) {
        const incoming = patch.providers?.[code]?.api_key;
        const oldEnc = current.providers?.[code]?.api_key_enc || '';
        next.providers[code] = { ...next.providers[code], api_key_enc: keepEnc(incoming, oldEnc) };
        delete next.providers[code].api_key;
        delete next.providers[code].api_key_masked;
        delete next.providers[code].has_key;
      }
      if (patch.api_key) next.providers.navasan = { ...next.providers.navasan, api_key_enc: keepEnc(patch.api_key, current.providers?.navasan?.api_key_enc || '') };
      delete (next as any).api_key;
      delete (next as any).api_key_enc;
    }
    if (key === 'sms') {
      next.kavenegar = { ...next.kavenegar, api_key_enc: keepEnc(patch.kavenegar?.api_key, current.kavenegar?.api_key_enc) };
      next.meli = { ...next.meli, password_enc: keepEnc(patch.meli?.password, current.meli?.password_enc) };
      delete (next as any).kavenegar.api_key; delete (next as any).meli.password;
    }
    if (key === 'email') {
      next.password_enc = keepEnc(patch.password, current.password_enc);
      next.mailgun = { ...next.mailgun, api_key_enc: keepEnc(patch.mailgun?.api_key, current.mailgun?.api_key_enc) };
      next.sendgrid = { ...next.sendgrid, api_key_enc: keepEnc(patch.sendgrid?.api_key, current.sendgrid?.api_key_enc) };
      delete (next as any).password; delete (next as any).mailgun.api_key; delete (next as any).sendgrid.api_key;
    }
    if (key === 'auth') {
      const incomingSecret = patch?.google?.client_secret ?? patch?.client_secret;
      const oldEnc = current?.google?.client_secret_enc || '';
      const enc = incomingSecret && !String(incomingSecret).includes('…') ? encryptSecret(String(incomingSecret)) : oldEnc;
      next.google = { ...(next.google || {}), client_secret_enc: enc };
      delete next.google.client_secret;
      delete next.google.client_secret_masked;
      delete next.google.has_secret;
    }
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

  /* تست واقعی آماده‌بودن درگاه (بدون ایجاد پرداخت) */
  async testPayment() {
    const s: any = await this.getGroup('payment');
    const provider = s?.provider;
    const merchant = String(s?.zarinpal?.merchant_id || '');
    const web = process.env.PUBLIC_WEB_URL || 'http://localhost:3002';
    const effectiveCallback = s?.callback_url || `${web}/payment/callback`;
    const issues: string[] = [];
    const warnings: string[] = [];
    if (!s?.enabled) issues.push('درگاه غیرفعال است (enabled = false)');
    if (provider !== 'zarinpal' && provider !== 'mock') issues.push('provider باید zarinpal یا mock باشد');
    if (provider === 'zarinpal' && merchant.length < 36) issues.push('merchant_id زرین‌پال تنظیم نشده (۳۶ کاراکتر)');
    if (!s?.callback_url) warnings.push(`callback_url خالی است؛ از پیش‌فرض استفاده می‌شود: ${effectiveCallback}`);
    let gatewayReachable = false;
    if (provider === 'zarinpal') {
      try {
        const base = s?.zarinpal?.sandbox ? 'https://sandbox.zarinpal.com' : 'https://payment.zarinpal.com';
        const r = await fetch(base + '/pg/v4/payment/request.json', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}), signal: AbortSignal.timeout(8000),
        });
        gatewayReachable = r.status > 0;
      } catch { gatewayReachable = false; }
      if (!gatewayReachable) warnings.push('سرور به درگاه زرین‌پال دسترسی ندارد — شبکه/فایروال/DNS را بررسی کنید');
    }
    return {
      success: issues.length === 0,
      data: {
        provider, enabled: !!s?.enabled, sandbox: !!s?.zarinpal?.sandbox,
        merchantConfigured: merchant.length >= 36,
        currency: s?.zarinpal?.currency || 'IRT',
        callbackUrl: effectiveCallback, callbackIsDefault: !s?.callback_url,
        gatewayReachable, issues, warnings,
      },
    };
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
