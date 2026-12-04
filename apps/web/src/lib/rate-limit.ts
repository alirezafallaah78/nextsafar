/**
 * Rate limiter در حافظه با auto-cleanup (رفع #11, #12)
 * 
 * ⚠️ محدودیت: فقط per-instance (Node.js process) کار می‌کند.
 *    برای production با چند instance یا serverless، Redis توصیه می‌شود.
 *    در Vercel/Cloudflare Workers: به جای این utility از Upstash Redis استفاده کنید.
 */

export interface RateLimitResult {
  success: boolean;
  /** تعداد درخواست‌های باقی‌مانده در پنجره فعلی */
  remaining: number;
  /** timestamp (ms) پایان پنجره — زمان reset شدن counter */
  reset: number;
  /** سقف کل پنجره */
  limit: number;
}

export interface RateLimitOptions {
  /** طول پنجره به میلی‌ثانیه */
  windowMs: number;
  /** حداکثر تعداد درخواست در پنجره */
  limit: number;
  /** (اختیاری) نام برای log — پیش‌فرض: "default" */
  name?: string;
}

const CLEANUP_INTERVAL_MS = 10 * 60 * 1000; // 10 دقیقه

export class RateLimiter {
  private hits = new Map<string, { count: number; expires: number }>();
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;
  private readonly name: string;

  constructor(private options: RateLimitOptions) {
    this.name = options.name ?? "default";
    // فقط در Node.js runtime (نه edge) — cleanup timer راه‌اندازی شود
    if (typeof setInterval !== "undefined") {
      this.cleanupTimer = setInterval(() => this.cleanup(), CLEANUP_INTERVAL_MS);
      // جلوگیری از نگه داشتن process باز توسط timer
      if (this.cleanupTimer && typeof this.cleanupTimer === "object" && "unref" in this.cleanupTimer) {
        (this.cleanupTimer as NodeJS.Timeout).unref();
      }
    }
  }

  /** بررسی می‌کند آیا درخواست مجاز است یا خیر */
  check(key: string): RateLimitResult {
    const now = Date.now();
    const record = this.hits.get(key);

    if (!record || record.expires < now) {
      // اولین درخواست در پنجره جدید
      this.hits.set(key, { count: 1, expires: now + this.options.windowMs });
      return {
        success: true,
        remaining: this.options.limit - 1,
        reset: now + this.options.windowMs,
        limit: this.options.limit,
      };
    }

    if (record.count >= this.options.limit) {
      return {
        success: false,
        remaining: 0,
        reset: record.expires,
        limit: this.options.limit,
      };
    }

    record.count++;
    return {
      success: true,
      remaining: this.options.limit - record.count,
      reset: record.expires,
      limit: this.options.limit,
    };
  }

  private cleanup() {
    const now = Date.now();
    for (const [key, record] of this.hits) {
      if (record.expires < now) this.hits.delete(key);
    }
  }

  /** برای testing */
  reset(key: string) {
    this.hits.delete(key);
  }
}

/* ═══ Helpers ═══ */

/**
 * استخراج IP معتبر از request
 * 
 * ⚠️ فقط اگر از trusted proxy (مثل Vercel/CloudFlare) می‌آییم،
 *    x-forwarded-for قابل اعتماد است. در پشت proxy ناشناخته،
 *    این header قابل spoof است.
 */
export function getClientIp(request: Request): string {
  // اولویت: x-forwarded-for (اولین IP در لیست = IP واقعی کلاینت)
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const real = request.headers.get("x-real-ip");
  if (real) return real;
  // fallback — برای dev یا جاهایی که IP در دسترس نیست
  return "unknown";
}

/** ساخت response استاندارد 429 با Retry-After header */
export function rateLimitResponse(result: RateLimitResult): Response {
  const retryAfter = Math.ceil((result.reset - Date.now()) / 1000);
  return new Response(
    JSON.stringify({
      ok: false,
      error: "rate_limited",
      message: `تعداد درخواست بیش از حد مجاز. ${retryAfter} ثانیه دیگر تلاش کنید.`,
      retry_after: retryAfter,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(retryAfter),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(result.reset),
      },
    },
  );
}