/** آدرس کانونیکال سایت؛ localhost در production هرگز نباید به SEO نشت کند. */
const RAW = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";
const IS_LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)/.test(RAW);
export const SITE_URL =
  process.env.NODE_ENV === "production" && IS_LOCAL ? "https://nextsafar.com" : RAW;
