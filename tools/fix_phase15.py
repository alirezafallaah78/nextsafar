#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import pathlib, re
ROOT = pathlib.Path.cwd()
assert (ROOT/"apps/web/src").is_dir(), "از ریشه‌ی ریپو اجرا کن"
def ok(m): print("  ✅", m)
def skip(m): print("  ⏭️ ", m)

# ── A) تایپ گمشده‌ی Tour (TS2305 در ۳ فایل) ──
p = ROOT/"apps/web/src/types/destination.ts"
s = p.read_text(encoding="utf-8")
if "export interface Tour " in s or "export interface Tour {" in s:
    skip("types/destination.ts (Tour قبلاً اضافه شده)")
else:
    s = s.rstrip() + """

/** تورِ نمایشی در صفحات مقصد (کارت‌ها و تورهای مرتبط) */
export interface Tour {
  id: number | string;
  title: string;
  slug: string;
  label?: string;
  image?: string;
  category?: string;
  difficulty?: string;
  duration_days: number;
  duration_nights?: number;
  price: number;
  price_unit?: string;
  featured?: boolean;
  description?: string;
  destination_city?: string;
  destination_country?: string;
  related_destinations?: string[];
}
"""
    p.write_text(s, encoding="utf-8"); ok("types/destination.ts → Tour")

# ── B) گارد آدرس سایت (localhost در production ممنوع) ──
helper = ROOT/"apps/web/src/lib/site-url.ts"
helper.write_text('''/** آدرس کانونیکال سایت؛ localhost در production هرگز نباید به SEO نشت کند. */
const RAW = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";
const IS_LOCAL = /^https?:\\/\\/(localhost|127\\.0\\.0\\.1|0\\.0\\.0\\.0)/.test(RAW);
export const SITE_URL =
  process.env.NODE_ENV === "production" && IS_LOCAL ? "https://nextsafar.com" : RAW;
''', encoding="utf-8"); ok("lib/site-url.ts")

for rel in ["apps/web/src/app/robots.ts", "apps/web/src/app/sitemap.ts"]:
    f = ROOT/rel; t = f.read_text(encoding="utf-8")
    old = 'const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";'
    if old in t:
        t = t.replace(old, 'import { SITE_URL as SITE } from "@/lib/site-url";')
        f.write_text(t, encoding="utf-8"); ok(rel)
    else:
        skip(rel)

# ── C) baseline lint: باگ‌ها error، سبکی‌ها warn ──
(ROOT/"apps/web/eslint.config.mjs").write_text('''import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/**"]),
  {
    // Baseline موقت: قواعد «باگ‌ساز» error می‌مانند، قواعد سبکی warn
    // تا وقتی کد تمیز شود و بتوانیم lint را در CI اجباری کنیم.
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "@next/next/no-html-link-for-pages": "error",
      "react-hooks/exhaustive-deps": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", {
        argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none",
      }],
      "@typescript-eslint/ban-ts-comment": "warn",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-require-imports": "warn",
      "react/no-unescaped-entities": "off",
      "@next/next/no-img-element": "warn",
      "@next/next/no-page-custom-font": "off",
      "prefer-const": "warn",
      "no-empty": ["warn", { allowEmptyCatch: true }],
    },
  },
]);

export default eslintConfig;
''', encoding="utf-8"); ok("eslint.config.mjs (baseline)")
print("\nتمام. حالا eslint --fix و خلاصه‌ی خطاها را اجرا کن.")
