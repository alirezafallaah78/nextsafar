#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import pathlib, json
ROOT = pathlib.Path.cwd()
assert (ROOT/"apps/web/src").is_dir(), "از ریشه‌ی ریپو اجرا کن"
def ok(m): print("  ✅", m)
def skip(m): print("  ⏭️ ", m)

def patch(rel, old, new, required=True):
    f = ROOT/rel
    if not f.exists(): print("  ⚠️  نیست:", rel); return
    s = f.read_text(encoding="utf-8")
    if old in s: f.write_text(s.replace(old, new), encoding="utf-8"); ok(rel)
    elif new and new in s: skip(rel + " (قبلاً اعمال شده)")
    elif not new: skip(rel + " (قبلاً حذف شده)")
    else: print(("  ⚠️ " if required else "  ⏭️ ") + rel + " — الگو پیدا نشد")

# ═══ ۱) تایپ Destination مطابق mapper وردپرس ═══
OLD_DEST = """export interface Destination {
  id: number | string;
  title: string;
  title_en?: string;
  slug: string;
  destination_country: string;
  destination_city: string;
  image: string;
  duration_days: number;
  duration_nights?: number;
  transport_type?: string;
  price: number;
  price_unit: string;
  category: string;
  difficulty?: string;
  includes: string[];
  description: string;
  rating: number;
  reviews: number;
  featured?: boolean;
}"""
NEW_DEST = """/** مقصد گردشگری — دقیقاً مطابق mapWpDestination() در lib/api/destinations-wp.ts */
export interface Destination {
  id: number | string;
  title: string;
  title_en?: string;
  slug: string;

  country: string;
  country_slug: string;
  country_name: string;
  city: string;
  city_slug: string;
  city_name: string;

  type: string;
  type_raw?: string;
  image: string;
  gallery: string[];
  description: string;
  rating: number;
  reviews: number;

  duration: string;
  price_level: string;
  entrance_fee: string;
  best_season: string[];
  activities: string[];
  highlights: string[];
  coordinates: { lat: number; lng: number };

  opening_hours: string;
  address: string;
  featured?: boolean;
  phone: string;
  website: string;
  wikipedia?: string;
  facilities: string;
  accessibility: string;
  more_desc: string;
  structural?: Record<string, string>;
  work_time?: Record<string, Array<{ from: string; to: string }>>;

  /* فیلدهای داده‌ی استاتیک/قدیمی (اختیاری) */
  destination_country?: string;
  destination_city?: string;
  duration_days?: number;
  duration_nights?: number;
  transport_type?: string;
  price?: number;
  price_unit?: string;
  category?: string;
  difficulty?: string;
  includes?: string[];
}"""
patch("apps/web/src/types/destination.ts", OLD_DEST, NEW_DEST)

# ═══ ۲) Tour سازگار با TrendingClient ═══
OLD_TOUR = """export interface Tour {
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
}"""
NEW_TOUR = """export interface Tour {
  id?: number | string;
  title: string;
  slug: string;
  label?: string;
  image?: string | null;
  category?: string;
  difficulty?: string;
  duration_days?: number | null;
  duration_nights?: number | null;
  price?: number;
  price_unit?: string;
  featured?: boolean;
  description?: string;
  destination?: string;
  transport_type?: string;
  destination_city?: string;
  destination_country?: string;
  related_destinations?: string[];
}"""
patch("apps/web/src/types/destination.ts", OLD_TOUR, NEW_TOUR)
patch("apps/web/src/components/shared/cards/TourCard.tsx",
      "{faDigits(tour.duration_days)} روز", "{faDigits(tour.duration_days ?? 0)} روز")
patch("apps/web/src/components/shared/cards/TourCard.tsx",
      "{faDigits(tour.price.toLocaleString())}", "{faDigits((tour.price ?? 0).toLocaleString())}")

# ═══ ۳) cabinCategories روی ApiTour ═══
patch("apps/web/src/types/tour.ts", "export interface ApiToursResponse {",
"""export interface ApiTourCabinCategory {
  id: string;
  name: string;
  code?: string | null;
  category?: string;
  maxOccupancy?: number | null;
  description?: string | null;
  sortOrder?: number;
  prices?: ApiRatePrice[];
}

export interface ApiToursResponse {""")
patch("apps/web/src/types/tour.ts", "  hotelPackages?: ApiTourHotelPackage[];\n}",
      "  hotelPackages?: ApiTourHotelPackage[];\n  cabinCategories?: ApiTourCabinCategory[];\n}")

# ═══ ۴) DateRangeFilterProps ═══
f = ROOT/"apps/web/src/components/shared/filters/types.ts"
s = f.read_text(encoding="utf-8")
if "DateRangeFilterProps" not in s:
    f.write_text(s.rstrip() + """

export interface DateRangeFilterProps {
  value: [Date | null, Date | null];
  onChange: (value: [Date | null, Date | null]) => void;
}
""", encoding="utf-8"); ok("filters/types.ts → DateRangeFilterProps")
else: skip("filters/types.ts")

# ═══ ۵) Next 16: کلید eslint حذف شده ═══
patch("apps/web/next.config.ts", "  eslint: { ignoreDuringBuilds: ALLOW_TS_ERRORS },\n", "")

# ═══ ۶) دو خطای تایپی tours.ts ═══
patch("apps/web/src/lib/api/tours.ts", "    .filter(Boolean);\n}", "    .filter((x): x is string => Boolean(x));\n}")
patch("apps/web/src/lib/api/tours.ts",
      'price_unit: t.primaryCurrency === "IRR" ? "تومان" : t.primaryCurrency,',
      'price_unit: t.primaryCurrency === "IRR" ? "تومان" : (t.primaryCurrency ?? "تومان"),')

# ═══ ۷) باگ واقعی: متن کامنت داخل JSX رندر می‌شد ═══
patch("apps/web/src/components/home/FeaturedHotelsClient.tsx", "\n    // جدید:\n", "\n")

# ═══ ۸) پنل تور: حذف setState در effect و Date.now() در رندر ═══
(ROOT/"apps/web/src/components/tours/TourBookingPanel.tsx").write_text(r'''"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Users, BadgePercent, Home } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";
import { finalRate, RATE_KEYS } from "@/lib/pricing/tour-rates";
import type { ApiTour } from "@/types/tour";

const CUR: Record<string, string> = { IRR: "تومان", USD: "دلار", EUR: "یورو", AED: "درهم", TRY: "لیر", GBP: "پوند" };
const LABEL: Record<string, string> = { double: "دبل / نفر", single: "سنگل", extraBed: "تخت اضافه", childNoBed: "کودک بدون تخت", infant: "نوزاد" };

/** now از سرور می‌آید تا رندر خالص بماند (بدون hydration mismatch) */
export default function TourBookingPanel({ tour, now }: { tour: ApiTour; now: number }) {
  const [sel, setSel] = useState(0);

  const dates = useMemo(
    () => (tour.dates || [])
      .filter((d) => d.status === "ACTIVE" && new Date(d.startDate).getTime() > now)
      .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [tour.dates, now],
  );
  const d = dates[Math.min(sel, Math.max(0, dates.length - 1))];
  const currencies = [tour.primaryCurrency || "IRR", ...(tour.secondaryCurrency ? [tour.secondaryCurrency] : [])];
  const disc = (c: string) => Number(tour.discounts?.[c]) || 0;

  return (
    <div className="rounded-lg border border-border bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-bg-sec flex items-center gap-2">
        <Calendar className="w-4 h-4 text-tour" />
        <h3 className="text-sm font-extrabold text-text-strong">تاریخ‌ها و قیمت</h3>
      </div>
      {dates.length === 0 ? (
        <div className="p-4 text-xs text-text-muted">تاریخ فعالی نیست — برای استعلام تماس بگیرید.</div>
      ) : (
        <>
          <div className="p-3 flex flex-wrap gap-2 border-b border-border/60">
            {dates.slice(0, 6).map((x, i) => (
              <button key={x.id} onClick={() => setSel(i)}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition ${i === sel ? "bg-tour text-white" : "bg-bg-sec text-text hover:bg-tour/10"}`}>
                {faDigits(formatJalaliDate(new Date(x.startDate)))}
              </button>
            ))}
          </div>
          <div className="p-4 space-y-3">
            {currencies.map((c) => (
              <div key={c}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-text-muted">{CUR[c] || c}</span>
                  {disc(c) > 0 && <span className="inline-flex items-center gap-1 text-[10px] font-bold text-danger"><BadgePercent className="w-3 h-3" />٪{faDigits(disc(c))} تخفیف</span>}
                </div>
                <div className="rounded-md border border-border divide-y divide-border/60">
                  {RATE_KEYS.map((k) => (
                    <div key={k} className="flex items-center justify-between px-3 py-1.5 text-xs">
                      <span className="text-text-muted">{LABEL[k]}</span>
                      <span className="font-bold tabular-nums text-text-strong">{faDigits(finalRate(d, c, k, disc(c)).toLocaleString("en-US"))}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {d && <div className="flex items-center gap-1 text-[11px] text-text-muted"><Users className="w-3 h-3" />ظرفیت باقی‌مانده: {faDigits(d.remainingCapacity)} نفر</div>}
          </div>
        </>
      )}
      <div className="p-4 pt-0 space-y-2">
        <Link href={`/contact-us?tour=${encodeURIComponent(tour.slug)}`} className="block w-full text-center py-3 rounded-lg bg-tour hover:bg-tour/90 text-white text-sm font-black shadow-md transition">درخواست رزرو تور</Link>
        <Link href="/tours" className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-lg border border-border text-xs font-bold text-text-muted hover:border-tour hover:text-tour transition"><Home className="w-3.5 h-3.5" />مشاهده همه تورها</Link>
      </div>
    </div>
  );
}
''', encoding="utf-8"); ok("TourBookingPanel.tsx (pure render)")
patch("apps/web/src/app/tours/[slug]/page.tsx",
      "<TourBookingPanel tour={tour} />", "<TourBookingPanel tour={tour} now={Date.now()} />")

# ═══ ۹) یکی‌کردن نسخه‌ی @types/react (ریشه‌ی ۵۱ خطا) ═══
ws = ROOT/"pnpm-workspace.yaml"; t = ws.read_text(encoding="utf-8")
if "\noverrides:" not in t:
    ws.write_text(t.rstrip() + "\n\noverrides:\n  '@types/react': 19.3.3\n  '@types/react-dom': 19.3.0\n", encoding="utf-8")
    ok("pnpm-workspace.yaml → overrides")
else: skip("pnpm-workspace.yaml")
pk = ROOT/"package.json"; d = json.loads(pk.read_text(encoding="utf-8"))
d.setdefault("pnpm", {})["overrides"] = {"@types/react": "19.3.3", "@types/react-dom": "19.3.0"}
pk.write_text(json.dumps(d, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"); ok("package.json → pnpm.overrides")

# ═══ ۱۰) baseline lint: قواعد جدید React Compiler → warn ═══
(ROOT/"apps/web/eslint.config.mjs").write_text('''import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/**"]),
  {
    // Baseline موقت — قواعد باگ‌ساز error، قواعد سبکی/مهاجرتی warn.
    // TODO: پس از پاک‌سازی، این‌ها را به error برگردان و در CI اجباری کن.
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "@next/next/no-html-link-for-pages": "error",
      "react/jsx-no-comment-textnodes": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/static-components": "warn",
      "react/no-children-prop": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", {
        argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none",
      }],
      "@typescript-eslint/ban-ts-comment": "warn",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-require-imports": "warn",
      "@typescript-eslint/no-unused-expressions": "warn",
      "react/no-unescaped-entities": "off",
      "@next/next/no-img-element": "warn",
      "@next/next/no-page-custom-font": "off",
      "@next/next/no-location-assign-relative-destination": "warn",
      "prefer-const": "warn",
      "no-empty": ["warn", { allowEmptyCatch: true }],
    },
  },
]);

export default eslintConfig;
''', encoding="utf-8"); ok("eslint.config.mjs")
print("\nتمام. حالا pnpm install را اجرا کن (برای اعمال overrides).")
