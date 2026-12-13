#!/usr/bin/env bash
API="${1:-http://localhost:3000/api/v1}"
MOBILE="${2:?شماره ادمین مثل 0912xxxxxxx}"
PASSW="${3:?رمز}"
LOGIN_PATH="${LOGIN_PATH:-/auth/login}"; LOGIN_FIELD="${LOGIN_FIELD:-mobile}"
PASS=0; FAIL=0
ok(){ echo "✅ $1"; PASS=$((PASS+1)); }
bad(){ echo "❌ $1"; FAIL=$((FAIL+1)); }
code(){ curl -s -o /tmp/fb -w '%{http_code}' "$@"; }
jpath(){ node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);const v=process.argv[1].split(".").filter(Boolean).reduce((o,k)=>o?.[k],j);console.log(v==null?"":v)}catch{console.log("")}})' "$1"; }
expect(){ if [ "$2" = "$3" ]; then ok "$1 (HTTP $3)"; else bad "$1 — انتظار $2 دریافت $3"; head -c 400 /tmp/fb; echo; fi; }

echo "── ۱) مسیر و گارد ──"
C=$(code "$API/admin/fleet/vehicles"); expect "بدون توکن → 401" 401 "$C"

echo "── ۲) لاگین ──"
C=$(code -X POST "$API$LOGIN_PATH" -H 'Content-Type: application/json' -d "{\"$LOGIN_FIELD\":\"$MOBILE\",\"password\":\"$PASSW\"}")
if [ "$C" != "200" ] && [ "$C" != "201" ]; then bad "لاگین (HTTP $C)"; head -c 400 /tmp/fb; echo; exit 1; fi
TOKEN=$(jpath data.accessToken </tmp/fb); [ -z "$TOKEN" ] && TOKEN=$(jpath data.token </tmp/fb)
[ -z "$TOKEN" ] && TOKEN=$(jpath data.access_token </tmp/fb); [ -z "$TOKEN" ] && TOKEN=$(jpath accessToken </tmp/fb)
[ -z "$TOKEN" ] && { bad "توکن پیدا نشد"; head -c 400 /tmp/fb; exit 1; }
ok "لاگین موفق"; AUTH="Authorization: Bearer $TOKEN"

echo "── ۳) ساخت کشتی ──"
SLUG="celestyal-crystal-$(date +%s)"
cat > /tmp/fleet-ship.json <<JSON
{"kind":"SHIP","name":"سلستیل کریستال","nameEn":"Celestyal Crystal","slug":"$SLUG","operator":"Celestyal","stars":5,"shortDescription":"کروز جزایر یونان","amenities":["رستوران","استخر","اسپا"],"specs":{"decks":9,"cabinsCount":732,"capacity":2028},"cabinTypes":[{"name":"داخلی","code":"IA","category":"INSIDE","maxOccupancy":4},{"name":"پنجره‌دار","code":"XA","category":"OCEANVIEW","maxOccupancy":4},{"name":"بالکن‌دار","code":"XB","category":"BALCONY","maxOccupancy":4},{"name":"سوئیت","code":"S","category":"SUITE","maxOccupancy":3}]}
JSON
C=$(code -X POST "$API/admin/fleet/vehicles" -H "$AUTH" -H 'Content-Type: application/json' -d @/tmp/fleet-ship.json)
expect "ساخت کشتی" 201 "$C"
SHIP_ID=$(jpath data.id </tmp/fb); CABIN1=$(jpath data.cabinTypes.0.id </tmp/fb)
[ -n "$SHIP_ID" ] && ok "شناسه: $SHIP_ID" || bad "شناسه برنگشت"

echo "── ۴) لیست و جزئیات ──"
C=$(code "$API/admin/fleet/vehicles?kind=SHIP" -H "$AUTH"); expect "لیست کشتی‌ها" 200 "$C"
grep -q "سلستیل" /tmp/fb && ok "کشتی در لیست هست" || bad "کشتی در لیست نیست"
C=$(code "$API/admin/fleet/vehicles/$SHIP_ID" -H "$AUTH"); expect "جزئیات" 200 "$C"
N=$(jpath data.cabinTypes.length </tmp/fb); [ "$N" = "4" ] && ok "۴ تایپ کابین" || bad "تعداد کابین: $N"

echo "── ۵) ویرایش + حفظ ID کابین (upsert) ──"
C=$(code -X PATCH "$API/admin/fleet/vehicles/$SHIP_ID" -H "$AUTH" -H 'Content-Type: application/json' -d "{\"kind\":\"SHIP\",\"name\":\"سلستیل کریستال\",\"slug\":\"$SLUG\",\"stars\":5,\"cabinTypes\":[{\"id\":\"$CABIN1\",\"name\":\"داخلی\",\"code\":\"IA\",\"category\":\"INSIDE\",\"maxOccupancy\":4},{\"name\":\"سوئیت رویال\",\"code\":\"SR\",\"category\":\"SUITE\",\"maxOccupancy\":2}]}")
expect "ویرایش" 200 "$C"
[ "$(jpath data.cabinTypes.0.id </tmp/fb)" = "$CABIN1" ] && ok "ID کابین حفظ شد" || bad "ID کابین عوض شد!"
N=$(jpath data.cabinTypes.length </tmp/fb); [ "$N" = "2" ] && ok "کابین‌های حذف‌شده پاک شدند" || bad "تعداد: $N (انتظار ۲)"

echo "── ۶) اعتبارسنجی‌ها ──"
C=$(code -X POST "$API/admin/fleet/vehicles" -H "$AUTH" -H 'Content-Type: application/json' -d "{\"kind\":\"SHIP\",\"name\":\"تکراری\",\"slug\":\"$SLUG\"}")
expect "slug تکراری → 409" 409 "$C"
C=$(code -X POST "$API/admin/fleet/vehicles" -H "$AUTH" -H 'Content-Type: application/json' -d '{"kind":"SHIP","name":"خطا","cabinTypes":[{"name":"کوپه","code":"K1","category":"COMPARTMENT_4"}]}')
expect "دسته قطار روی کشتی → 400" 400 "$C"
C=$(code -X POST "$API/admin/fleet/vehicles" -H "$AUTH" -H 'Content-Type: application/json' -d '{"kind":"SHIP","name":"خطا","cabinTypes":[{"name":"الف","code":"X","category":"INSIDE"},{"name":"ب","code":"X","category":"BALCONY"}]}')
expect "کد کابین تکراری → 400" 400 "$C"

echo "── ۷) قطار + حذف ──"
C=$(code -X POST "$API/admin/fleet/vehicles" -H "$AUTH" -H 'Content-Type: application/json' -d "{\"kind\":\"TRAIN\",\"name\":\"قطار تست\",\"slug\":\"test-train-$(date +%s)\",\"operator\":\"رجا\",\"cabinTypes\":[{\"name\":\"کوپه ۴ تخته\",\"code\":\"C4\",\"category\":\"COMPARTMENT_4\",\"maxOccupancy\":4},{\"name\":\"کوپه ۶ تخته\",\"code\":\"C6\",\"category\":\"COMPARTMENT_6\",\"maxOccupancy\":6},{\"name\":\"سالنی\",\"code\":\"SL\",\"category\":\"SALON\"}]}")
expect "ساخت قطار" 201 "$C"
TRAIN_ID=$(jpath data.id </tmp/fb)
C=$(code -X DELETE "$API/admin/fleet/vehicles/$TRAIN_ID" -H "$AUTH"); expect "حذف قطار" 200 "$C"
C=$(code "$API/admin/fleet/vehicles/$TRAIN_ID" -H "$AUTH"); expect "قطار حذف‌شده → 404" 404 "$C"

echo; echo "نتیجه: $PASS موفق / $FAIL ناموفق"
[ "$FAIL" -eq 0 ]
