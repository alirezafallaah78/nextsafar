#!/usr/bin/env bash
ROOT="/var/www/nextsafar"   # اگر گام ۱ مسیر دیگری نشان داد، همین را عوض کنید
cd "$ROOT" || exit 1
echo "اجرا در: $(pwd)"
PASS=0; FAIL=0
ok(){ echo "✅ $1"; PASS=$((PASS+1)); }
bad(){ echo "❌ $1"; FAIL=$((FAIL+1)); }
chk(){ if eval "$2" >/dev/null 2>&1; then ok "$1"; else bad "$1"; fi; }

echo "── فاز ۰ ──"
chk "فایل‌های .bak حذف شده‌اند" '! find apps packages -name "*.bak-*" | grep -q .'
chk ".gitignore الگوی bak دارد" 'grep -q "bak-" .gitignore'
chk "RolesGuard روی کنترلر تورها" 'grep -q "RolesGuard" apps/api/src/admin/admin-tours.controller.ts && grep -q "@Roles" apps/api/src/admin/admin-tours.controller.ts'
chk "migration baseline ساخته شده" 'ls packages/db/prisma/migrations/*baseline* >/dev/null'

echo "── فاز ۱: فایل‌ها ──"
for f in fleet.module.ts fleet.service.ts fleet.controller.ts dto/vehicle.dto.ts; do
  chk "apps/api/src/fleet/$f" "test -f apps/api/src/fleet/$f"
done
chk "FleetModule در app.module ثبت شده" 'grep -q "FleetModule" apps/api/src/app.module.ts'
chk "مدل Vehicle در schema" 'grep -q "^model Vehicle " packages/db/prisma/schema.prisma'
chk "مدل VehicleCabinType در schema" 'grep -q "^model VehicleCabinType " packages/db/prisma/schema.prisma'
chk "migration ناوگان ساخته شده" 'ls packages/db/prisma/migrations/*fleet* >/dev/null'

echo "── فاز ۱: دیتابیس ──"
if [ -z "${DATABASE_URL:-}" ]; then
  for e in packages/db/.env .env apps/api/.env apps/api/.env.host apps/api/.env.docker; do
    if [ -f "$e" ]; then set -a; . "$e" 2>/dev/null; set +a; [ -n "${DATABASE_URL:-}" ] && break; fi
  done
fi
(cd packages/db && npx prisma validate >/dev/null 2>&1) && ok "prisma validate" || bad "prisma validate"
ST=$(cd packages/db && npx prisma migrate status 2>&1)
echo "$ST" | grep -q "up to date" && ok "migrate status: up to date" || { bad "migrate status"; echo "$ST" | tail -6; }
(cd packages/db && node -e 'const{PrismaClient}=require("@prisma/client");const p=new PrismaClient();(async()=>{const v=await p.vehicle.count();const c=await p.vehicleCabinType.count();console.log("   Vehicle="+v,"CabinType="+c);await p.$disconnect()})().catch(e=>{console.error("   "+e.message);process.exit(1)})') \
  && ok "جدول‌ها + کلاینت Prisma سالم" || bad "جدول‌ها/کلاینت (migrate dev یا prisma generate نشده؟)"

echo "── بیلد API ──"
(cd apps/api && pnpm build >/tmp/fleet-build.log 2>&1) && ok "بیلد API موفق" || { bad "بیلد API — لاگ: /tmp/fleet-build.log"; tail -15 /tmp/fleet-build.log; }

echo; echo "نتیجه: $PASS موفق / $FAIL ناموفق"
[ "$FAIL" -eq 0 ]
