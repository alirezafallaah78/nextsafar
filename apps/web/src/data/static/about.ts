import { ShieldCheck, HeartHandshake, Sparkles, Globe2, Target, Users } from "lucide-react";
import type { IconItem } from "./types";

export const ABOUT_STATS = [
  { value: "۱۲۰+", label: "مقصد فعال" },
  { value: "۸۵۰+", label: "هتل همکار" },
  { value: "۹۸٪", label: "رضایت مشتری" },
  { value: "۲۴/۷", label: "پشتیبانی" },
];

export const ABOUT_VALUES: IconItem[] = [
  { icon: ShieldCheck, title: "اعتماد و شفافیت", description: "قیمت‌گذاری شفاف و پرداخت امن در تمام مراحل رزرو." },
  { icon: HeartHandshake, title: "مشتری‌مداری", description: "پشتیبانی واقعی انسانی، پیش و پس از سفر." },
  { icon: Sparkles, title: "نوآوری", description: "برنامه‌ریز هوشمند سفر و جستجوی لحظه‌ای قیمت." },
  { icon: Globe2, title: "نگاه جهانی", description: "پوشش مقاصد داخلی و خارجی با استانداردهای بین‌المللی." },
];

export const ABOUT_TIMELINE = [
  { year: "۱۳۸", title: "آغاز مسیر", text: "شکل‌گیری ایده‌ی یک پلتفرم یکپارچه‌ی سفر." },
  { year: "۱۳۹۹", title: "راه‌اندازی", text: "انتشار نسخه‌ی اول رزرو هتل و تور." },
  { year: "۱۴۰۱", title: "گسترش", text: "افزودن پرواز، ویزا و راهنمای مقاصد." },
  { year: "۱۴۴", title: "سفر هوشمند", text: "رونمایی از برنامه‌ریز سفر با هوش مصنوعی." },
];

export const ABOUT_MISSION = {
  icon: Target,
  title: "مأموریت ما",
  text: "ساده‌کردن سفر برای هر ایرانی؛ از جستجو و مقایسه تا رزرو و پشتیبانی، همه در یک پلتفرم شفاف و قابل اعتماد.",
};

export const ABOUT_AUDIENCE = {
  icon: Users,
  title: "برای چه کسانی؟",
  text: "مسافران انفرادی، خانواده‌ها و کسب‌وکارهایی که به دنبال رزرو سریع، قیمت منصفانه و پشتیبانی مطمئن هستند.",
};