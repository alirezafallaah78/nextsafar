#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Phase 5: رنگ اصلی سایت + گرید ۳ ستونه + حداقل فونت ۱۲px"""
import pathlib, re, sys
ROOT = pathlib.Path.cwd()
if not (ROOT/"apps/web/src/components/tours/explorer").is_dir(): sys.exit("❌ از ریشه‌ی ریپو اجرا کن")
def ok(m): print("  ✅", m)
def skip(m): print("  ⏭️ ", m)
def patch(p, old, new, req=True):
    f = ROOT/p
    if not f.exists(): print("  ⚠️  نیست:", p); return
    s = f.read_text(encoding="utf-8")
    if old in s: f.write_text(s.replace(old,new), encoding="utf-8"); ok(p)
    elif new and new in s: skip(p+" (قبلاً اعمال شده)")
    else: print(("  ⚠️ " if req else "  ⏭️ ")+p+" — الگو پیدا نشد")
def rex(p, pat, rep, req=True):
    f = ROOT/p
    if not f.exists(): print("  ⚠️  نیست:", p); return
    s = f.read_text(encoding="utf-8"); s2 = re.sub(pat, rep, s)
    if s2 != s: f.write_text(s2, encoding="utf-8"); ok(p)
    else: print(("  ⚠️ " if req else "  ⏭️ ")+p+" — regex مچ نشد")

# ═══ ۲) پالت = رنگ اصلی سایت ═══
patch("apps/web/src/components/tours/explorer/theme.ts",
      'const BRAND = { a: "#0e5563", b: "#0e5563", c: "#0e5563" };',
      'const BRAND = { a: "var(--color-primary)", b: "var(--color-primary-dark)", c: "var(--color-primary)" };')

# ═══ ۲) دکمه‌های دسته‌بندی با رنگ سایت + جلوه‌ی ملایم ═══
(ROOT/"apps/web/src/components/tours/explorer/ExperienceSwitcher.tsx").write_text(r"""'use client';
import { Ship, Train, MapPin, Backpack, Layers } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { KIND_THEME, type KindKey } from "./theme";

const KIND_ICON: Record<KindKey, typeof Ship> = {
  ALL: Layers, SINGLE: Backpack, COMBINED: MapPin, CRUISE: Ship, TRAIN: Train,
};

/** سوییچ نوع تور — رنگ اصلی سایت + جلوه‌ی ملایم (بدون گرادیان/اورورا) */
export function ExperienceSwitcher({ kind, setKind, counts }: {
  kind: KindKey; setKind: (k: KindKey) => void; counts: Record<KindKey, number>;
}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
      {(Object.keys(KIND_THEME) as KindKey[]).map((k) => {
        const I = KIND_ICON[k];
        const active = kind === k;
        return (
          <button key={k} onClick={() => setKind(k)} aria-pressed={active}
            className={`group relative rounded-xl border p-4 text-right transition-all duration-300 ${
              active
                ? "border-primary bg-primary text-white shadow-[0_10px_26px_rgba(67,171,255,0.32)] -translate-y-0.5"
                : "border-border bg-white hover:border-primary hover:-translate-y-0.5 hover:shadow-card-hover"
            }`}>
            <span className={`mb-2.5 inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
              active ? "bg-white/20 text-white" : "bg-primary-lightest text-primary group-hover:bg-primary-light"
            }`}>
              <I className="w-5 h-5" />
            </span>
            <div className={`text-sm font-extrabold ${active ? "text-white" : "text-text-strong"}`}>
              {KIND_THEME[k].label}
            </div>
            <div className={`mt-0.5 text-[12px] font-bold ${active ? "text-white/85" : "text-text-muted"}`}>
              {faDigits(counts[k] || 0)} تور
            </div>
            <span className={`absolute left-3 top-3 h-2 w-2 rounded-full bg-white transition-opacity ${active ? "opacity-100" : "opacity-0"}`} />
          </button>
        );
      })}
    </div>
  );
}
""".replace("'use client';", '"use client";', 1))
ok("ExperienceSwitcher.tsx (رنگ سایت + جلوه)")

# ═══ ۳) گرید ۳ ستونه + حذف کارت عریض + کارت جمع‌وجورتر ═══
patch("apps/web/src/components/tours/explorer/ToursExplorer.tsx",
      '<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">',
      '<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">')
CARD = "apps/web/src/components/tours/explorer/TourCard.tsx"
rex(CARD, r'\s*\$\{wide \? "sm:col-span-2" : ""\}', '')
rex(CARD, r'\$\{wide \? "h-\[240px\]" : "h-\[190px\]"\}', 'h-[160px]')
rex(CARD, r'\$\{wide \? "text-lg" : "text-sm"\}', 'text-sm')
rex(CARD, r'  const wide = i === 0;\n', '')
rex(CARD, r'<Price t=\{t\} big=\{wide\} />', '<Price t={t} />')
rex(CARD, r'<div className="p-4 flex flex-col gap-2\.5 flex-1">', '<div className="p-3.5 flex flex-col gap-2 flex-1">')

# ═══ ۴) حداقل فونت ۱۲px ═══
FONT_FILES = [
 "apps/web/src/components/tours/explorer/ToursExplorer.tsx",
 "apps/web/src/components/tours/explorer/TourCard.tsx",
 "apps/web/src/components/tours/explorer/QuickView.tsx",
 "apps/web/src/components/tours/explorer/ExperienceSwitcher.tsx",
 "apps/web/src/components/tours/sections/TourFiltersSidebar.tsx",
 "apps/web/src/components/tours/TourBookingPanel.tsx",
 "apps/web/src/components/tours/TourKindSections.tsx",
 "apps/web/src/components/tours/TourHotels.tsx",
 "apps/web/src/components/tours/ToursList.tsx",
 "apps/web/src/app/tours/page.tsx",
 "apps/web/src/app/tours/[slug]/page.tsx",
 "apps/web/src/components/shared/filters/AmenitiesFilter.tsx",
 "apps/web/src/components/shared/filters/CategoryFiltersSidebar.tsx",
 "apps/web/src/components/shared/filters/CheckboxGroupFilter.tsx",
 "apps/web/src/components/shared/filters/FilterSection.tsx",
 "apps/web/src/components/shared/filters/PriceRangeSlider.tsx",
 "apps/web/src/components/shared/filters/RatingFilter.tsx",
 "apps/web/src/components/shared/filters/StarRatingFilter.tsx",
 "apps/web/src/components/shared/filters/SearchFilter.tsx",
 "apps/web/src/components/shared/filters/FilterChips.tsx",
 "apps/web/src/components/shared/filters/MobileFilterSheet.tsx",
 "apps/web/src/components/shared/common/SortSelect.tsx",
]
total = 0
for p in FONT_FILES:
    f = ROOT/p
    if not f.exists(): skip(p); continue
    s = f.read_text(encoding="utf-8")
    n = len(re.findall(r"text-\[(?:[0-9]|1[01])px\]", s))
    if n:
        f.write_text(re.sub(r"text-\[(?:[0-9]|1[01])px\]", "text-[12px]", s), encoding="utf-8")
        total += n; ok(f"{p.split('src/')[-1]} → {n} مورد")
print(f"\n══════ تمام — {total} اندازه‌فونت به ۱۲px ارتقا یافت ══════")
