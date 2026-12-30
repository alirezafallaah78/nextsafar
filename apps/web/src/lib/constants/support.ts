/** کانال‌های پشتیبانی — منبع واحد برای دکمه چت و نوار رزرو */
export const SUPPORT = {
  phone: "02182801754",
  phoneIntl: "+982182801754",
  email: "info@nextsafar.com",
  /** شماره واتس‌اپ پشتیبانی با فرمت بین‌المللی بدون + (مثال: 98912xxxxxxx). خالی = ردیف واتس‌اپ نمایش داده نمی‌شود. */
  whatsapp: "",
  hours: "پاسخ‌گویی ۲۴ ساعته",
} as const;

export const hasWhatsapp = () => SUPPORT.whatsapp.trim().length > 0;
export const whatsappHref = () => `https://wa.me/${SUPPORT.whatsapp.trim()}`;