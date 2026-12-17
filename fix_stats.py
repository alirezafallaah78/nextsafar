#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اصلاح شمارندهٔ تور فعال — تورها از بک‌اند اصلی گرفته شوند، بقیه از وردپرس."""
import os, sys, shutil, datetime

ROOT = os.getcwd()
F = 'apps/web/src/lib/api/stats.ts'
P = os.path.join(ROOT, F)

if not os.path.isfile(P):
    print('❌ فایل پیدا نشد: ' + F); sys.exit(1)

old = open(P, encoding='utf-8').read()

# اگر قبلاً اصلاح شده، خارج شو
if 'getActiveToursCount' in old:
    print('✅ قبلاً اصلاح شده است.'); sys.exit(0)

new = '''import { buildApiUrl } from "./config";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

export type SiteStats = Record<string, number>;

/* ═══ گرفتن تعداد تورهای فعال از بک‌اند اصلی (نه وردپرس) ═══ */
async function getActiveToursCount(signal: AbortSignal): Promise<number | null> {
  try {
    const res = await fetch(`${API_BASE}/tours?per_page=1`, {
      next: { revalidate: 3600 },
      signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.meta?.total ?? data?.total ?? null;
  } catch {
    return null;
  }
}

export async function getSiteStats(): Promise<SiteStats> {
  const deadline = AbortSignal.timeout(6000);

  /* ─── ۱) تورها از بک‌اند اصلی ─── */
  const toursCount = await getActiveToursCount(deadline);

  /* ─── ۲) بقیه شمارنده‌ها از وردپرس (fallback) ─── */
  const candidates: Record<string, string[]> = {
    hotel: ["hotel", "hotels"],
    destination: ["destination", "destinations"],
    visa: ["visa", "visas"],
    travelguide: ["travelguide", "travelguides", "travel-guide"],
    restaurant: ["restaurant", "restaurants"],
  };

  const out: SiteStats = {};
  await Promise.all(
    Object.entries(candidates).map(async ([key, bases]) => {
      for (const base of bases) {
        if (deadline.aborted) break;
        const n = await getCountByBase(base, deadline);
        if (n !== null) {
          out[key] = n;
          return;
        }
      }
      out[key] = 0;
    }),
  );

  /* تور را از نتیجهٔ بک‌اند پر می‌کنیم (اگر API در دسترس نبود = ۰) */
  out.tour = toursCount ?? 0;
  return out;
}

async function getCountByBase(
  base: string,
  signal: AbortSignal,
): Promise<number | null> {
  try {
    const res = await fetch(buildApiUrl(`wp/v2/${base}?per_page=1&_fields=id`), {
      next: { revalidate: 3600 },
      signal,
    });
    if (!res.ok) return null;
    const total = res.headers.get("x-wp-total");
    return total ? parseInt(total, 10) : 0;
  } catch {
    return null;
  }
}
'''

# بک‌آپ
ts = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
backup = os.path.join(ROOT, '.statsfix-backup-' + ts, F)
os.makedirs(os.path.dirname(backup), exist_ok=True)
shutil.copy2(P, backup)

# اعمال
open(P, 'w', encoding='utf-8').write(new)

# راستی‌آزمایی
check = open(P, encoding='utf-8').read()
assert 'getActiveToursCount' in check
assert 'API_BASE' in check
assert 'out.tour = toursCount ?? 0' in check
assert 'tour' not in check.split('candidates: Record<string, string[]>')[1].split('await Promise.all')[0]
# tour نباید در candidates وردپرس باشد
between = check.split('candidates: Record<string, string[]>')[1].split('};')[0]
assert 'tour:' not in between

print('✅ اصلاح شد:')
print('   • شمارندهٔ «تور فعال» از بک‌اند اصلی (API 3000) خوانده می‌شود')
print('   • بقیه (هتل، مقصد، ویزا، راهنمای سفر) از وردپرس')
print('   • اگر API در دسترس نبود، تور = 0')
print('   • بک‌آپ: ' + backup)
