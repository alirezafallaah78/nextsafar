"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[route-error]", error);
  }, [error]);

  return (
    <main className="ns-container flex min-h-[60vh] items-center justify-center py-16">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-danger/10">
          <AlertTriangle className="h-8 w-8 text-danger" aria-hidden="true" />
        </div>

        <h1 className="mb-3 text-xl font-extrabold text-text-strong md:text-2xl">
          مشکلی در نمایش این صفحه پیش آمد
        </h1>
        <p className="mb-8 text-sm leading-relaxed text-text-muted">
          ارتباط با سرور برقرار نشد یا داده‌ای نامعتبر دریافت شد. معمولاً با یک
          تلاش مجدد حل می‌شود.
        </p>

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button type="button" onClick={reset} className="ns-btn ns-btn-primary w-full sm:w-auto">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            تلاش مجدد
          </button>
          <Link href="/" className="ns-btn ns-btn-outline w-full sm:w-auto">
            <Home className="h-4 w-4" aria-hidden="true" />
            صفحه اصلی
          </Link>
        </div>

        {error.digest && (
          <p className="mt-8 text-[11px] text-text-subtle" dir="ltr">
            کد پیگیری: {error.digest}
          </p>
        )}
      </div>
    </main>
  );
}