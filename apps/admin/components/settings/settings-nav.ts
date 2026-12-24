import type { ComponentType } from "react"
import {
  Database, Mail, MessageSquare, Search as SearchIcon,
  Settings as SettingsIcon, CreditCard, Bot, Map as MapIcon, ShieldCheck, RefreshCw,
} from "lucide-react"

export interface SettingLink {
  href: string
  label: string
  desc: string
  icon: ComponentType<{ className?: string }>
  colorClass: string
  exact?: boolean
}

/* ═══ منبع واحد حقیقت برای ناوبری تنظیمات ═══
   هم سایدبار (SettingsLayout) و هم کارت‌های صفحهٔ /settings از همین لیست می‌خوانند
   تا همیشه یکسان و کامل باشند. */
export const settingLinks: SettingLink[] = [
  { href: "/settings", label: "نمای کلی", desc: "", icon: SettingsIcon, colorClass: "", exact: true },
  { href: "/settings/general", label: "عمومی", desc: "نام سایت، اطلاعات تماس، زبان و حالت تعمیر و نگهداری", icon: SettingsIcon, colorClass: "bg-blue-500/10 text-blue-500" },
  { href: "/settings/ai", label: "هوش مصنوعی", desc: "کلیدها، مدل‌ها، محدودیت‌ها و پرامپت‌های Gemini", icon: Bot, colorClass: "bg-violet-500/10 text-violet-500" },
  { href: "/settings/maps", label: "نقشه", desc: "پروایدر کاشی نقشه، استایل و توکن دسترسی", icon: MapIcon, colorClass: "bg-emerald-500/10 text-emerald-500" },
  { href: "/settings/auth", label: "ورود و احراز هویت", desc: "ورود با گوگل، کد یک‌بارمصرف و مدت نشست کاربران", icon: ShieldCheck, colorClass: "bg-indigo-500/10 text-indigo-500" },
  { href: "/settings/sms", label: "پیامک (SMS)", desc: "ملی پیامک / کاوه‌نگار، پترن کد تایید و تست ارسال", icon: MessageSquare, colorClass: "bg-orange-500/10 text-orange-500" },
  { href: "/settings/email", label: "ایمیل", desc: "SMTP / Mailgun / SendGrid و تست اتصال", icon: Mail, colorClass: "bg-green-500/10 text-green-500" },
  { href: "/settings/payment", label: "درگاه پرداخت", desc: "درگاه‌های بانکی، شناسه پذیرنده و تنظیمات مالی", icon: CreditCard, colorClass: "bg-purple-500/10 text-purple-500" },
  { href: "/settings/seo", label: "سئو و آنالیتیکس", desc: "متا تگ‌ها، نقشه سایت و ابزارهای آنالیتیکس", icon: SearchIcon, colorClass: "bg-pink-500/10 text-pink-500" },
  { href: "/settings/sync", label: "همگام‌سازی وردپرس", desc: "اتصال به وردپرس، وبهوک و همگام‌سازی محتوا", icon: RefreshCw, colorClass: "bg-cyan-500/10 text-cyan-500" },
  { href: "/settings/backup", label: "پشتیبان‌گیری", desc: "بکاپ خودکار از دیتابیس و فایل‌ها", icon: Database, colorClass: "bg-red-500/10 text-red-500" },
]

/* کارت‌های صفحهٔ نمای کلی = همهٔ لینک‌ها به‌جز خودِ «نمای کلی» */
export const settingModules = settingLinks.filter((l) => !l.exact)
