#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اصلاح رنگ منوهای سایدبار ادمین — از ریشهٔ مونوریپو: python3 fix_sidebar.py"""
import os, sys, shutil, datetime
ROOT=os.getcwd()
F='apps/admin/components/layout/sidebar.tsx'
PAIRS=[
    ('          "group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-all hover:text-white",\n          active\n            ? "bg-primary text-primary-foreground shadow-sm"\n            : "text-muted-foreground hover:bg-accent hover:text-foreground",','          "group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-all",\n          active\n            ? "bg-primary text-white shadow-sm hover:bg-primary hover:text-white"\n            : "text-muted-foreground hover:bg-accent hover:text-foreground",',1),
    ('                        "group flex items-center rounded-md transition-all",\n                        active\n                          ? "bg-primary text-primary-foreground shadow-sm"\n                          : childActive\n                            ? "bg-accent text-foreground"\n                            : "text-muted-foreground hover:bg-accent hover:text-foreground"','                        "group flex items-center rounded-md transition-all",\n                        (active || childActive)\n                          ? "bg-primary text-white shadow-sm hover:bg-primary"\n                          : "text-muted-foreground hover:bg-accent hover:text-foreground"',1),
    ('className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-sm font-medium hover:text-white transition-all"','className={cn("flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-sm font-medium transition-all", (active || childActive) ? "text-white hover:text-white" : "text-muted-foreground hover:text-foreground")}',1),
    ('                                "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-all",\n                                cActive\n                                  ? "bg-primary text-primary-foreground shadow-sm"\n                                  : "text-muted-foreground hover:bg-accent hover:text-foreground"','                                "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-all",\n                                cActive\n                                  ? "bg-primary text-white shadow-sm hover:bg-primary hover:text-white"\n                                  : "text-muted-foreground hover:bg-accent hover:text-foreground"',1),
    ('"bg-primary-foreground/20 text-primary-foreground"','"bg-white/20 text-white"',3),
]
p=os.path.join(ROOT,F)
if not os.path.isfile(p):
    print('❌ فایل پیدا نشد: '+F+'\nاز /var/www/nextsafar اجرا کن.'); sys.exit(1)
c=open(p,encoding='utf-8').read()
if '(active || childActive)' in c and 'bg-primary text-white' in c:
    print('✅ قبلاً اصلاح شده است.'); sys.exit(0)
errs=[]
for old,new,exp in PAIRS:
    n=c.count(old)
    if n!=exp: errs.append((old[:60],n,exp))
if errs:
    print('❌ نسخهٔ فایل با ریپازیتوری فرق دارد؛ چیزی تغییر نکرد:')
    for s,n,e in errs: print('   • count=%d expected=%d :: %s...'%(n,e,s))
    sys.exit(1)
ts=datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
bdir=os.path.join(ROOT,'.sidebarfix-backup-'+ts)
os.makedirs(os.path.join(bdir,os.path.dirname(F)),exist_ok=True)
shutil.copy2(p,os.path.join(bdir,F))
for old,new,exp in PAIRS: c=c.replace(old,new)
open(p,'w',encoding='utf-8').write(c)
assert 'text-primary-foreground' not in c
print('✅ سایدبار اصلاح شد.')
print('   • بک‌اپ: '+bdir)
print('   • حالت فعال: آبی اصلی + متن/آیکون سفید')
print('   • هاور: باکس آبی ملایم + متن مشکی')
