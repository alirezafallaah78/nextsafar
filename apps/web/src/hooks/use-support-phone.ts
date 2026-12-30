"use client";
import { useEffect, useState } from "react";

/** شماره پشتیبانی از تنظیمات عمومی بک‌اند (همان فیلدی که فوتر می‌خواند).
 *  layout آن را روی <body data-support-phone> می‌گذارد؛ این‌جا خوانده می‌شود.
 *  SSR-safe: رندر اول fallback، بعد از mount مقدار واقعی. */
const FALLBACK_PHONE = "02182801754";

const toLatinDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
   .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** 021… → +9821… تا تماس روی هر شبکه/اپراتور درست برقرار شود */
const toIntl = (raw: string) => {
  let d = toLatinDigits(raw).replace(/[^\d+]/g, "");
  if (d.startsWith("0098")) d = "+" + d.slice(2);
  else if (d.startsWith("+98")) { /* already intl */ }
  else if (d.startsWith("98") && d.length > 10) d = "+" + d;
  else if (d.startsWith("0")) d = "+98" + d.slice(1);
  return d;
};

export function useSupportPhone() {
  const [phone, setPhone] = useState(FALLBACK_PHONE);
  useEffect(() => {
    const p = document.body.getAttribute("data-support-phone");
    if (p && p.trim()) setPhone(p.trim());
  }, []);
  return { phone, display: phone, telHref: `tel:${toIntl(phone)}` };
}
