import { encryptSecret } from '../common/crypto.util';

/** پرامپت‌ها عیناً از ai-trip-planner-endpoint.php پورت شده‌اند — از ادمین قابل ویرایش */
export const DEFAULT_PROMPTS = {
  intent: `تو دستیار سفر سایت NextSafar هستی. پیام کاربر و تاریخچه را ببین و نیت را تشخیص بده.
قوانین تشخیص نیت:
- plan: کاربر برنامه روزبه‌روز/چند روزه می‌خواهد.
- recommend: کاربر معرفی/پیشنهاد هتل، مقصد، رستوران یا دیدنی می‌خواهد.
- question: سایر سوال‌های سفر.
{{history}}
پیام کاربر: {{message}}
خروجی فقط JSON.`,
  answer: `تو دستیار صمیمی سفر سایت NextSafar هستی. فقط به حوزه سفر پاسخ بده.
{{context}}
{{history}}
سوال کاربر: {{question}}
پاسخ فارسی صمیمی، حداکثر ۱۲۰ کلمه. در انتها ۲ پیشنهاد پیگیری کوتاه بده.
خروجی JSON.`,
  entity_description: `تو یک نویسنده حرفه‌ای سفر برای سایت «سفر بعدی» (NextSafar) هستی.
اطلاعات زیر درباره «{{subject}}» را داری:
{{info}}
## وظیفه تو:
یک توضیح فارسی، صمیمی، جذاب و کاربردی درباره «{{subject}}» بنویس.
## قوانین:
1. لحن دوستانه و صمیمی (مثل یک دوست که تجربه سفر دارد)
2. حداکثر ۱۵۰ کلمه
3. اگر اطلاعات محدود است، بر اساس دانش عمومی‌ات درباره این مکان تکمیل کن
4. شامل: معرفی کلی، ویژگی‌های برجسته، مناسب برای چه کسانی، و یک نکته کاربردی
5. اگر ستاره/امتیاز دارد، حتماً ذکر کن
6. اگر امکانات خاصی دارد، چند مورد مهم را نام ببر
7. در انتها یک جمله انگیزشی برای سفر بگو
8. از ایموجی مناسب استفاده کن (حداکثر ۳-۴ تا)
فقط متن توضیح را بنویس. بدون عنوان، بدون علامت نقل‌قول. خروجی JSON با کلید description.`,
  real_world: `برای شهر {{destination}} دقیقاً {{count}} مورد واقعی و مشهور از نوع ({{kinds}}) پیشنهاد بده. فقط JSON.`,
  plan: `تو یک برنامه‌ریز سفر حرفه‌ای، صمیمی و با تجربه هستی.
## اطلاعات درخواست کاربر:
- **مقصد:** {{destination}}
- **کشور:** {{country}}
- **مدت سفر:** {{days}} روز
- **بودجه:** {{budget_label}}
- **تعداد مسافر:** {{travelers}} نفر
- {{interests_line}}
## داده‌های واقعی سایت ما (حتماً از این‌ها استفاده کن):
{{site_data}}
## دستورالعمل‌ها:
1. لحن دوستانه و صمیمی.
2. اولویت با داده‌های سایت.
3. تنوع روزانه.
4. واقع‌بینانه باش.
5. بودجه‌بندی برای هر روز.
6. slug‌ها رو دقیق استفاده کن.
7. عنوان جذاب برای کل سفر.
8. خلاصه دوستانه.
9. فقط برای آیتم‌های لیست بالا slug و entity_type پر کن. برای بقیه slug خالی و entity_type = custom.
10. هتل پیشنهادی فقط از لیست سایت.
حالا یک برنامه سفر کامل برای {{days}} روز در {{destination}} بساز.`,
  refusal_text: 'من فقط می‌تونم درباره سفر و گردشگری کمکت کنم 🙂 درباره مقصدها، هتل‌ها، تورها یا برنامه سفر بپرس.',
  unavailable: 'الان سرویس در دسترس نیست. لطفاً ۱-۲ دقیقه بعد دوباره امتحان کن 🙂',
  plan_ack: 'عالی! دارم برای «{{destination}}» یک برنامه {{days}} روزه می‌چینم 🗺️ چند لحظه صبر کن...',
  cached_ack: 'این برنامه رو از قبل آماده داشتم برات 😍',
  guest_chat_limit: 'سهمیه گفتگوی امروزت تمام شد؛ برای ادامه رایگان ثبت‌نام کن 🙂',
  user_chat_limit: 'سهمیه گفتگوی امروزت تمام شد؛ فردا دوباره در خدمتم 🙂',
  guest_plan_limit: 'سهمیه رایگان امروز شما ({{max}} برنامه) تمام شد. برای ساخت برنامه بیشتر ثبت‌نام کن.',
  user_plan_limit: 'سهمیه روزانه شما ({{max}} برنامه) تمام شده.',
  default_suggestions: ['برنامه ۳ روزه استانبول', 'هتل ارزان در دبی', 'ویزای ترکیه چه مدارکی می‌خواد؟'],
};

export function envKeys() {
  return (process.env.GEMINI_API_KEYS || '')
    .split(',').map((s) => s.trim()).filter(Boolean)
    .map((k, i) => ({
      id: 'k' + (i + 1), label: 'کلید ' + (i + 1),
      api_key_enc: encryptSecret(k), rpm: 12, rpd: 450, weight: 1, enabled: true,
    }));
}

export const DEFAULT_AI = {
  enabled: true,
  provider: 'gemini',
  plan_model_chain: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash"],
  chat_model_chain: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash"],
  model_limits: { lite: { rpm: 15, rpd: 450 }, flash: { rpm: 8, rpd: 18 } },
  model_thinking: {"gemini-3.8-flash": {"thinkingBudget": 0}, "gemini-3.7-flash": {"thinkingLevel": "low"}, "gemini-3.5-flash-lite": {"thinkingLevel": "low"}, "gemini-3.1-flash-lite": {"thinkingLevel": "low"}} as Record<string, any>,
  keys: [] as any[],
  limits: { guest_chat_daily: 5, user_chat_daily: 60, guest_plans_daily: 3, user_plans_daily: 20, max_message_chars: 2000 },
  features: { web_search: false, smart_cache_hours: 24, context_cache_hours: 6, answer_cache_hours: 6 },
};

export const DEFAULT_MAPS = {
  provider: 'jawg',
  style: 'jawg-sunny',
  access_token: process.env.JAWG_ACCESS_TOKEN || '',
  tile_url: 'https://tile.jawg.io/{style}/{z}/{x}/{y}.png?access-token={token}',
  fallback_url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '© <a href="https://www.jawg.io">Jawg</a> © OpenStreetMap contributors',
  max_zoom: 19,
};

export const DEFAULT_SMS = {
  provider: 'meli_payamak', // 'kavenegar' | 'meli_payamak' | 'disabled'
  enabled: true,
  signature: 'سفر بعدی ایرانیان',
  kavenegar: { api_key_enc: '', sender: '', template: 'nextsafar-otp' },
  meli: { username: '', password_enc: '', sender: '', body_id: 0 },
};

export const DEFAULT_EMAIL = {
  provider: 'smtp', // 'smtp' | 'mailgun' | 'sendgrid' | 'disabled'
  enabled: true,
  host: '', port: 587, encryption: 'tls', username: '', password_enc: '',
  from_email: '', from_name: 'سفر بعدی ایرانیان',
  mailgun: { api_key_enc: '', domain: '' },
  sendgrid: { api_key_enc: '' },
};

export const DEFAULT_AUTH = {
  google: { enabled: false, client_id: '', client_secret_enc: '' },
  otp: { ttl_seconds: 120, resend_seconds: 60, max_attempts: 5, length: 6 },
  session_days: 30,
};

export const DEFAULT_GENERAL = {
  siteName: 'سفر بعدی ایرانیان',
  siteNameEn: 'Next Safar Iranian',
  siteUrl: 'https://nextsafar.com',
  supportPhone: '021-8280 1754',
  supportEmail: 'info@nextsafar.com',
  address: 'تهران، صادقیه، فلکه اول، مجتمع تجاری گلدیس',
  tagline: 'رزرو پرواز، هتل و تور با پشتیبانی ۲۴ ساعته؛ تجربه‌ای ساده، شفاف و مطمئن.',
  timezone: 'Asia/Tehran',
  language: 'fa',
  currency: 'IRR',
  maintenanceMode: false,
  maintenanceMessage: 'سایت در حال بروزرسانی است؛ به‌زودی برمی‌گردیم.',
};

export const DEFAULT_SEO = {
  defaultTitle: 'سفر بعدی | رزرو هتل، تور، ویزا و بلیط',
  titleTemplate: '%s | سفر بعدی ایرانیان',
  defaultDescription: 'بهترین قیمت هتل، تور، ویزا و بلیط پرواز در سفر بعدی ایرانیان.',
  defaultKeywords: 'هتل,تور,ویزا,بلیط پرواز,سفر,گردشگری',
  ogImage: '',
  twitterHandle: '',
  googleAnalyticsId: '',
  googleSearchConsole: '',
  robotsTxt: '',
  sitemapEnabled: true,
};

export const DEFAULT_PAYMENT = {
  provider: 'zarinpal',
  enabled: false,
  zarinpal: { merchant_id: '', sandbox: true, currency: 'IRT' },
  callback_url: '',
  min_amount: 0,
  max_amount: 0,
};

export function fill(tpl: string, vars: Record<string, any>): string {
  return (tpl || '').replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] ?? '') as string);
}

export const DEFAULT_EXCHANGE = {
  provider: 'navasan',
  fallback_provider: 'arzdigital',
  enabled: true,
  refresh_minutes: 10,
  margin_percent: 0,
  stale_minutes: 180,
  unit_divisors: {} as Record<string, number>,
  failover: { enabled: true, cooldown_minutes: 30, max_primary_failures: 2 },
  providers: {
    navasan: { api_key_enc: '', base_url: 'http://api.navasan.tech/latest/' },
    arzdigital: { api_key_enc: '', base_url: 'https://api.arzdigital.com/v1/prices' },
  } as Record<string, { api_key_enc: string; base_url: string }>,
};
