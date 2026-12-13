/**
 * اعتبارسنجی هشداردهنده‌ی متغیرهای محیطی.
 * فقط گزارش می‌دهد؛ هرگز throw نمی‌کند تا بیلد/اجرا نشکند.
 * تنها در پروسه‌ی اصلی CLI چاپ می‌شود (نه workerهای Turbopack)،
 * و هشدارهای host فقط در اجرای واقعی production (`next start`).
 */

function has(v: string | undefined): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

/* پروسه‌ی اصلی CLI: argv[1] به باینری next اشاره می‌کند، نه اسکریپت worker */
const argv1 = process.argv[1] ?? "";
const isMainCli = /[\\/]next$|[\\/]next\.js$|[\\/]bin[\\/]next$/.test(argv1);

function isBuildNow(): boolean {
  return (
    process.env.NEXT_PHASE === "phase-production-build" ||
    /(?:^|\s)build(?:\s|$)/.test(process.argv.join(" "))
  );
}

function isRuntimeProd(): boolean {
  return process.env.NODE_ENV === "production" && !isBuildNow();
}

export function collectEnvIssues(): string[] {
  const issues: string[] = [];
  const runtimeProd = isRuntimeProd();

  const wpBase = process.env.WP_API_URL || process.env.NEXT_PUBLIC_WP_API_URL;
  if (!has(wpBase)) {
    issues.push(
      "WP_API_URL یا NEXT_PUBLIC_WP_API_URL تنظیم نشده — درخواست‌های API به fallback محلی (cms.nextsafar.local) می‌روند.",
    );
  } else if (runtimeProd && /^http:\/\//i.test(wpBase)) {
    issues.push("آدرس backend در production روی http:// است (mixed-content). از https:// استفاده کنید.");
  } else if (runtimeProd && /\.local(\/|:|$)/i.test(wpBase)) {
    issues.push("آدرس backend در production به دامنه‌ی .local اشاره می‌کند و در دسترس نخواهد بود.");
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const front = process.env.NEXT_PUBLIC_FRONTEND_URL;
  if (!has(site) && !has(front)) {
    issues.push(
      "NEXT_PUBLIC_SITE_URL یا NEXT_PUBLIC_FRONTEND_URL تنظیم نشده — metadataBase، OG و redirectهای auth به localhost برمی‌گردند.",
    );
  }

  const gid = process.env.GOOGLE_CLIENT_ID;
  const gsec = process.env.GOOGLE_CLIENT_SECRET;
  if (has(gid) !== has(gsec)) {
    issues.push("GOOGLE_CLIENT_ID و GOOGLE_CLIENT_SECRET باید هر دو تنظیم شوند (ورود با گوگل ناقص است).");
  } else if (has(gid) && !has(process.env.NS_INTERNAL_SECRET)) {
    issues.push("ورود با گوگل فعال است ولی NS_INTERNAL_SECRET تنظیم نشده — resolve-user رد می‌شود.");
  }

  if (runtimeProd && !has(process.env.NEXT_PUBLIC_WP_URL)) {
    issues.push("NEXT_PUBLIC_WP_URL در production تنظیم نشده — پروکسی /wp-content به fallback محلی می‌رود.");
  }

  return issues;
}

let warned = false;

export function warnEnvOnce(): void {
  if (warned) return;
  /* workerهای بیلد و هر پروسه‌ی غیراصلی: سکوت */
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (!isMainCli) return;
  warned = true;

  const issues = collectEnvIssues();
  if (issues.length === 0) return;

  console.warn("\n[env] پیکربندی محیط ناقص است:");
  for (const msg of issues) console.warn(`  ⚠ ${msg}`);
  console.warn("  → نمونه‌ی کامل متغیرها در .env.example\n");
}