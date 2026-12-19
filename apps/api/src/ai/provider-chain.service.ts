import { Injectable, Logger } from '@nestjs/common';
import { SettingsService } from '../settings/settings.service';
import { KeyPoolService } from './key-pool.service';
import { geminiGenerate, GeminiResult } from './gemini.client';

/** معادل TripProviderChain پلاگین: زنجیره مدل × استخر کلید */
@Injectable()
export class ProviderChainService {
  private readonly logger = new Logger(ProviderChainService.name);

  constructor(private settings: SettingsService, private pool: KeyPoolService) {}

  async generateJson(
    prompt: string, schema: any,
    opts: { temperature?: number; maxTokens?: number; timeoutMs?: number } = {},
    task: 'chat' | 'plan' = 'chat',
  ): Promise<GeminiResult> {
    const ai: any = await this.settings.getAiConfig();
    if (!ai.enabled) return { success: false, error: 'AI غیرفعال است' };
    if (!(ai.keys || []).some((k: any) => k.enabled && k.api_key)) return { success: false, error: 'هیچ کلید AI تنظیم نشده' };
    const chain: string[] = task === 'plan' ? ai.plan_model_chain : ai.chat_model_chain;
    let last: GeminiResult = { success: false, error: 'no_capacity' };
    for (const model of chain || []) {
      const maxTries = Math.max((ai.keys || []).length * 2, 2);
      for (let i = 0; i < maxTries; i++) {
        const key = await this.pool.pick(model, ai);
        if (!key) break; // ظرفیت این مدل تمام → مدل بعدی
        await this.pool.reserve(key, model);
        const result = await geminiGenerate(key.api_key, model, prompt, { ...opts, schema, thinking: ai.model_thinking?.[model] ?? null });
        await this.pool.report(key, model, result, ai);
        if (result.success) return result;
        last = result;
        this.logger.warn(`AI fail [${model}/${key.id}] HTTP ${result.status}: ${(result.error || '').slice(0, 140)}`);
        if (result.status === 0 || result.status === 503) break; // timeout/شبکه → مدل بعدی
      }
    }
    return last;
  }
}
