#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اصلاح باگ تطبیق خدمات تور — تطبیق بر اساس name به جای id"""
import os, sys, shutil, datetime

ROOT = os.getcwd()
F = 'apps/admin/components/tours/steps/step-services.tsx'
p = os.path.join(ROOT, F)

if not os.path.isfile(p):
    print('❌ فایل پیدا نشد: ' + F); sys.exit(1)

c = open(p, encoding='utf-8').read()

# بررسی قبلاً اصلاح شده
if 'findServiceNameById' in c:
    print('✅ قبلاً اصلاح شده است.'); sys.exit(0)

PAIRS = [
    # 1. اضافه کردن تابع کمکی findServiceNameById قبل از isSelected
    (
        '  const isSelected = (id: string) => services.some(s => s.id === id)\n  const getAirline = (id: string) => services.find(s => s.id === id)?.airline ?? ""',
        '''  /* ═══ تطبیق بر اساس نام (چون id کاتالوگ در دیتابیس ذخیره نمی‌شود) ═══ */
  const findServiceNameById = (id: string): string => {
    for (const cat of Object.values(TOUR_SERVICES_CATALOG)) {
      const found = cat.services.find((s) => s.id === id);
      if (found) return found.name;
    }
    return "";
  }

  const isSelected = (id: string) => {
    const name = findServiceNameById(id);
    return services.some((s) => s.name === name);
  }
  const getAirline = (id: string) => {
    const name = findServiceNameById(id);
    return services.find((s) => s.name === name)?.airline ?? "";
  }''',
        1,
    ),
    # 2. اصلاح toggleService برای حذف بر اساس name
    (
        '    if (isSelected(service.id)) {\n      onChange({ ...data, services: services.filter(s => s.id !== service.id) })\n    } else {',
        '    if (isSelected(service.id)) {\n      onChange({ ...data, services: services.filter((s) => s.name !== service.name) })\n    } else {',
        1,
    ),
    # 3. اصلاح setAirline
    (
        '  const setAirline = (id: string, airline: string) => {\n    onChange({ ...data, services: services.map(s => s.id === id ? { ...s, airline } : s) })\n  }',
        '  const setAirline = (id: string, airline: string) => {\n    const name = findServiceNameById(id);\n    onChange({ ...data, services: services.map((s) => (s.name === name ? { ...s, airline } : s)) })\n  }',
        1,
    ),
]

errs = []
for old, new, exp in PAIRS:
    n = c.count(old)
    if n != exp:
        errs.append((old[:60], n, exp))

if errs:
    print('❌ نسخهٔ فایل با ریپازیتوری فرق دارد؛ چیزی تغییر نکرد:')
    for s, n, e in errs:
        print('   • count=%d expected=%d :: %s...' % (n, e, s))
    sys.exit(1)

# بک‌آپ
ts = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
bdir = os.path.join(ROOT, '.servicesfix-backup-' + ts)
os.makedirs(os.path.join(bdir, os.path.dirname(F)), exist_ok=True)
shutil.copy2(p, os.path.join(bdir, F))

# اعمال
for old, new, exp in PAIRS:
    c = c.replace(old, new, 1)
open(p, 'w', encoding='utf-8').write(c)

# راستی‌آزمایی
check = open(p, encoding='utf-8').read()
assert 'findServiceNameById' in check
assert 's.name === name' in check
assert check.count('s.id === id') == 0  # نباید تطبیق قدیمی باقی بماند
print('✅ اصلاح شد:')
print('   • تطبیق خدمات بر اساس «نام» (که در دیتابیس ذخیره می‌شود)')
print('   • افزودن، حذف و تغییر ایرلاین همه بر اساس name')
print('   • بک‌آپ: ' + bdir)
