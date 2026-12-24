import { ProxyAgent } from 'undici';

export interface GeminiResult {
  success: boolean;
  data?: any;
  usage?: { model: string; total_tokens: number; duration_ms: number };
  error?: string;
  status?: number;
  retryDelaySec?: number;
}

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const proxyUrl = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy || '';
const dispatcher = proxyUrl ? new ProxyAgent(proxyUrl) : undefined;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function toGeminiSchema(s: any): any {
  if (!s || typeof s !== 'object') return s;
  const out: any = {};
  for (const [k, v] of Object.entries(s)) {
    if (k === 'type') out.type = String(v).toUpperCase();
    else if (k === 'properties') {
      out.properties = {};
      for (const [pk, pv] of Object.entries(v)) out.properties[pk] = toGeminiSchema(pv);
    } else if (k === 'items') out.items = toGeminiSchema(v);
    else out[k] = v;
  }
  return out;
}

export async function geminiGenerate(
  apiKey: string, model: string, prompt: string,
  opts: { temperature?: number; maxTokens?: number; schema?: any; timeoutMs?: number; thinking?: any } = {},
): Promise<GeminiResult> {
  const t0 = Date.now();
  const base: any = { temperature: opts.temperature ?? 0.4, maxOutputTokens: opts.maxTokens ?? 1024 };
  if (opts.schema) { base.responseMimeType = 'application/json'; base.responseSchema = toGeminiSchema(opts.schema); }
  if (opts.thinking) base.thinkingConfig = opts.thinking;

  let cfg = base;
  let stripped = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${BASE}/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: cfg }),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 90000),
        ...(dispatcher ? { dispatcher } : {}),
      } as any);
      const json: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg = json?.error?.message || `HTTP ${res.status}`;
        if (res.status === 400 && cfg.thinkingConfig && !stripped && /thinking|budget|level/i.test(errMsg)) {
          const { thinkingConfig, ...rest } = cfg; cfg = rest; stripped = true; continue;
        }
        let retryDelaySec = 0;
        for (const d of json?.error?.details || []) {
          if (String(d['@type'] || '').includes('RetryInfo') && d.retryDelay) retryDelaySec = parseInt(d.retryDelay) || 0;
        }
        return { success: false, status: res.status, error: errMsg, retryDelaySec };
      }
      const text = (json?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('');
      let data: any = null;
      if (opts.schema) {
        try { data = JSON.parse(text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim()); }
        catch {
          const m = text.match(/\{[\s\S]*\}/);
          if (m) { try { data = JSON.parse(m[0]); } catch {} }
          if (!data) return { success: false, status: 200, error: 'پاسخ JSON نامعتبر از مدل' };
        }
      }
      return { success: true, data, usage: { model, total_tokens: json?.usageMetadata?.totalTokenCount || 0, duration_ms: Date.now() - t0 } };
    } catch (e: any) {
      const isTimeout = e?.name === 'TimeoutError';
      if (!isTimeout && attempt < 2) { await sleep(1200 * (attempt + 1)); continue; }
      return { success: false, status: 0, error: isTimeout ? 'timeout' : (e?.message || 'fetch failed') };
    }
  }
  return { success: false, status: 0, error: 'retry exhausted' };
}
