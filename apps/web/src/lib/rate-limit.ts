/**
 * Upstash/Redis REST اگر ست شده باشد (چند-instance safe)، وگرنه حافظه‌ی process + هشدار.
 * IP فقط از trusted proxy گرفته می‌شود (TRUST_PROXY_HOPS، پیش‌فرض ۱).
 */
export interface RateLimitResult { success: boolean; remaining: number; reset: number; limit: number }
export interface RateLimitOptions { windowMs: number; limit: number; name?: string }

const REST_URL = process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const REDIS_ON = Boolean(REST_URL && REST_TOKEN);
let warned = false;

async function redisHit(key: string, windowMs: number): Promise<{ count: number; pttl: number } | null> {
  try {
    const res = await fetch(`${REST_URL}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${REST_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", key], ["PTTL", key]]),
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    const out = (await res.json()) as Array<{ result?: number }>;
    const count = Number(out?.[0]?.result ?? 0);
    let pttl = Number(out?.[1]?.result ?? -1);
    if (count > 0 && pttl < 0) {
      await fetch(`${REST_URL}/pexpire/${encodeURIComponent(key)}/${windowMs}`, {
        headers: { Authorization: `Bearer ${REST_TOKEN}` }, cache: "no-store",
        signal: AbortSignal.timeout(1500),
      }).catch(() => null);
      pttl = windowMs;
    }
    return { count, pttl: pttl > 0 ? pttl : windowMs };
  } catch { return null; }
}

export class RateLimiter {
  private hits = new Map<string, { count: number; expires: number }>();
  private readonly name: string;
  constructor(private options: RateLimitOptions) {
    this.name = options.name ?? "default";
    if (!REDIS_ON && !warned && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
      warned = true;
      console.warn("[rate-limit] Redis تنظیم نشده — rate limit فقط per-instance است.");
    }
    const t = setInterval(() => this.cleanup(), 10 * 60 * 1000);
    if (t && typeof t === "object" && "unref" in t) (t as NodeJS.Timeout).unref();
  }

  private memory(key: string): RateLimitResult {
    const now = Date.now();
    const r = this.hits.get(key);
    if (!r || r.expires < now) {
      this.hits.set(key, { count: 1, expires: now + this.options.windowMs });
      return { success: true, remaining: this.options.limit - 1, reset: now + this.options.windowMs, limit: this.options.limit };
    }
    if (r.count >= this.options.limit) return { success: false, remaining: 0, reset: r.expires, limit: this.options.limit };
    r.count++;
    return { success: true, remaining: this.options.limit - r.count, reset: r.expires, limit: this.options.limit };
  }

  async check(key: string): Promise<RateLimitResult> {
    const full = `rl:${this.name}:${key}`;
    if (REDIS_ON) {
      const hit = await redisHit(full, this.options.windowMs);
      if (hit) {
        return { success: hit.count <= this.options.limit, remaining: Math.max(0, this.options.limit - hit.count), reset: Date.now() + hit.pttl, limit: this.options.limit };
      }
    }
    return this.memory(full);
  }

  private cleanup() { const now = Date.now(); for (const [k, v] of this.hits) if (v.expires < now) this.hits.delete(k); }
  reset(key: string) { this.hits.delete(`rl:${this.name}:${key}`); }
}

export function getClientIp(request: Request): string {
  const hops = Math.max(0, Number(process.env.TRUST_PROXY_HOPS ?? 1));
  if (hops === 0) return "local";
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    return parts[Math.max(0, parts.length - hops)] || "unknown";
  }
  return request.headers.get("x-real-ip") || request.headers.get("cf-connecting-ip") || "unknown";
}

export function rateLimitResponse(result: RateLimitResult): Response {
  const retryAfter = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));
  return new Response(
    JSON.stringify({ success: false, error: { code: "RATE_LIMIT_EXCEEDED", message: `تعداد درخواست بیش از حد مجاز. ${retryAfter} ثانیه بعد تلاش کنید.` }, retry_after: retryAfter }),
    { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(retryAfter), "X-RateLimit-Limit": String(result.limit), "X-RateLimit-Remaining": "0", "X-RateLimit-Reset": String(result.reset) } },
  );
}
