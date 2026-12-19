import { Inject, Injectable, Logger } from '@nestjs/common';
import { REDIS } from '../redis/redis.module';
import Redis from 'ioredis';
import { SettingsService } from '../settings/settings.service';

/** استخر کلیدها: RPM/RPD per key+model در Redis با ریست نیمه‌شب Pacific + cooldown خودکار */
@Injectable()
export class KeyPoolService {
  private readonly logger = new Logger(KeyPoolService.name);
  private local = new Map<string, number>(); // fallback اگر Redis قطع شد

  constructor(@Inject(REDIS) private redis: Redis, private settings: SettingsService) {}

  pacificDay(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
  }

  limitsFor(model: string, ai: any) {
    const kind = model.includes('lite') ? 'lite' : 'flash';
    return ai.model_limits?.[kind] || { rpm: 10, rpd: 100 };
  }

  private async getCount(key: string): Promise<number> {
    try { return parseInt((await this.redis.get(key)) || '0') || 0; }
    catch { return this.local.get(key) || 0; }
  }
  private async incr(key: string, ttl: number): Promise<void> {
    try { const v = await this.redis.incr(key); if (v === 1) await this.redis.expire(key, ttl); }
    catch { this.local.set(key, (this.local.get(key) || 0) + 1); }
  }
  private async setTtl(key: string, val: string, ttl: number): Promise<void> {
    try { await this.redis.set(key, val, 'EX', ttl); } catch { this.local.set(key, parseInt(val)); }
  }
  private async exists(key: string): Promise<boolean> {
    try { return (await this.redis.exists(key)) === 1; } catch { return this.local.has(key); }
  }

  async pick(model: string, ai: any): Promise<any | null> {
    const lim = this.limitsFor(model, ai);
    const day = this.pacificDay();
    const minute = Math.floor(Date.now() / 60000);
    const candidates: { key: any; score: number }[] = [];
    for (const key of ai.keys || []) {
      if (!key.enabled || !key.api_key) continue;
      if (await this.exists(`ai:cd:${key.id}`)) continue;
      if (await this.exists(`ai:cd:${key.id}:${model}`)) continue;
      const rpm = await this.getCount(`ai:rpm:${key.id}:${model}:${minute}`);
      const rpd = await this.getCount(`ai:rpd:${key.id}:${model}:${day}`);
      const keyRpd = await this.getCount(`ai:rpd:${key.id}:${day}`);
      if (rpm >= Math.min(lim.rpm, key.rpm || lim.rpm)) continue;
      if (rpd >= lim.rpd || keyRpd >= (key.rpd || 450)) continue;
      const score = (rpd / lim.rpd) + (keyRpd / (key.rpd || 450)) + Math.random() * 0.05;
      candidates.push({ key, score: score / (key.weight || 1) });
    }
    if (!candidates.length) return null;
    candidates.sort((a, b) => a.score - b.score);
    return candidates[0].key;
  }

  async reserve(key: any, model: string): Promise<void> {
    const day = this.pacificDay();
    const minute = Math.floor(Date.now() / 60000);
    await this.incr(`ai:rpm:${key.id}:${model}:${minute}`, 90);
    await this.incr(`ai:rpd:${key.id}:${model}:${day}`, 172800);
    await this.incr(`ai:rpd:${key.id}:${day}`, 172800);
  }

  async report(key: any, model: string, result: any, ai: any): Promise<void> {
    if (result.success) return;
    if (result.status === 429) {
      const daily = /per\s*day|daily|RESOURCE_EXHAUSTED/i.test(result.error || '');
      if (daily) {
        const lim = this.limitsFor(model, ai);
        await this.setTtl(`ai:rpd:${key.id}:${model}:${this.pacificDay()}`, String(lim.rpd), 172800);
        this.logger.warn(`کلید ${key.id} مدل ${model}: سهمیه روزانه پر شد`);
      } else {
        await this.setTtl(`ai:cd:${key.id}:${model}`, '1', Math.max(result.retryDelaySec || 60, 30));
      }
    } else if (result.status === 400 || result.status === 403) {
      await this.setTtl(`ai:cd:${key.id}`, '1', 3600);
      this.logger.error(`کلید ${key.id} نامعتبر/مسدود (HTTP ${result.status}) — یک ساعت cooldown`);
    }
  }

  async usageSnapshot() {
    const ai: any = await this.settings.getAiConfig();
    const day = this.pacificDay();
    const models = [...new Set([...(ai.plan_model_chain || []), ...(ai.chat_model_chain || [])])];
    const out: any[] = [];
    for (const key of ai.keys || []) {
      let cooldown = 0;
      try { cooldown = await this.redis.ttl(`ai:cd:${key.id}`); } catch {}
      const perModel: any = {};
      for (const m of models) {
        perModel[m] = {
          used_today: await this.getCount(`ai:rpd:${key.id}:${m}:${day}`),
          cap: this.limitsFor(m, ai).rpd,
          cooldown: await this.exists(`ai:cd:${key.id}:${m}`),
        };
      }
      out.push({ id: key.id, label: key.label, enabled: key.enabled, total_today: await this.getCount(`ai:rpd:${key.id}:${day}`), total_cap: key.rpd || 450, cooldown_sec: cooldown > 0 ? cooldown : 0, models: perModel });
    }
    return { pacific_day: day, keys: out };
  }
}
