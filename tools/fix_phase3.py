#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import pathlib, json, re
ROOT = pathlib.Path.cwd()
def ok(m): print("  ✅", m)
def skip(m): print("  ⏭️ ", m)

# ۱) برداشتن فلگ موقت تایپ
env = ROOT/"apps/web/.env.local"
if env.exists():
    lines = [l for l in env.read_text(encoding="utf-8").split("\n")
             if "NS_ALLOW_TS_ERRORS" not in l and "موقت تا رفع خطاهای تایپ" not in l]
    env.write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8"); ok(".env.local → فلگ موقت حذف شد")
else: skip(".env.local")

# ۲) CI: تایپ‌چک و lint اجباری شوند
ci = ROOT/".github/workflows/ci-cd.yml"
s = ci.read_text(encoding="utf-8")
s = s.replace("          NS_ALLOW_TS_ERRORS: '1'\n", "")
s = s.replace("        run: pnpm --filter nextsafar-frontend type-check\n        continue-on-error: true\n",
              "        run: pnpm --filter nextsafar-frontend type-check\n")
s = s.replace("        run: pnpm --filter nextsafar-frontend lint\n        continue-on-error: true\n",
              "        run: pnpm --filter nextsafar-frontend lint\n")
s = s.replace("Type check (report)", "Type check").replace("Lint (report)", "Lint")
ci.write_text(s, encoding="utf-8"); ok("CI → type-check و lint اجباری")

# ۳) انتقال تنظیمات pnpm به workspace yaml و حذف فیلد مرده
pk = ROOT/"package.json"; d = json.loads(pk.read_text(encoding="utf-8"))
p = d.pop("pnpm", None)
ws = ROOT/"pnpm-workspace.yaml"; y = ws.read_text(encoding="utf-8")
if p and p.get("onlyBuiltDependencies"):
    have = set(re.findall(r"^\s*-\s*'?([\w@/.-]+)'?\s*$", y, re.M))
    missing = [x for x in p["onlyBuiltDependencies"] if x not in have]
    if missing:
        m = re.search(r"^onlyBuiltDependencies:\s*$", y, re.M)
        if m:
            end = m.end()
            block = re.match(r"(\n(?:\s*-\s*[^\n]*\n)*)", y[end:])
            insert_at = end + (block.end(1) if block else 0)
            y = y[:insert_at] + "".join(f"  - {x}\n" for x in missing) + y[insert_at:]
            ws.write_text(y, encoding="utf-8"); ok("onlyBuiltDependencies → workspace.yaml")
pk.write_text(json.dumps(d, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"); ok("package.json → فیلد pnpm حذف شد")

# ۴) هشدار Redis فقط در runtime (نه هنگام build)
rl = ROOT/"apps/web/src/lib/rate-limit.ts"; t = rl.read_text(encoding="utf-8")
old = '    if (!REDIS_ON && !warned && process.env.NODE_ENV === "production") {'
new = '    if (!REDIS_ON && !warned && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {'
if old in t: rl.write_text(t.replace(old, new), encoding="utf-8"); ok("rate-limit → هشدار فقط runtime")
else: skip("rate-limit")
print("\nتمام.")
