import { Phone, Mail, MapPin, Clock } from "lucide-react";
import { SITE } from "@/lib/constants/site";
import type { FAQItem } from "@/components/shared/sections/FAQSection";

export const CONTACT_CHANNELS = [
  { icon: Phone, title: "تلفن پشتیبانی", lines: [SITE.phoneDisplay], href: `tel:${SITE.phone}`, action: "تماس بگیرید" },
  { icon: Mail, title: "ایمیل", lines: [SITE.email], href: `mailto:${SITE.email}`, action: "ارسال ایمیل" },
  { icon: MapPin, title: "دفتر مرکزی", lines: [SITE.address] },
  { icon: Clock, title: "ساعات کاری", lines: [SITE.hours] },
];

export const CONTACT_FAQ: FAQItem[] = [
  { q: "زمان پاسخ‌گویی به پیام‌ها چقدر است؟", a: "در روزهای کاری کمتر از ۲۴ ساعت پاسخ می‌دهیم." },
  { q: "برای پیگیری رزرو با کجا تماس بگیرم؟", a: "با شماره پشتیبانی تماس بگیرید و کد رزرو را اعلام کنید." },
  { q: "امکان همکاری تجاری وجود دارد؟", a: "بله، از طریق فرم با موضوع «همکاری» پیام بدهید." },
];