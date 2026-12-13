"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  return (
    <html lang="fa" dir="rtl">
      <head>
        <title>خطای غیرمنتظره | سفر بعدی</title>
        <meta name="robots" content="noindex" />
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          color: "#1f2937",
          fontFamily: "IRANSansX, Tahoma, system-ui, sans-serif",
          lineHeight: 1.7,
        }}
      >
        <div style={{ maxWidth: 420, padding: 24, textAlign: "center" }}>
          <div
            style={{
              width: 64,
              height: 64,
              margin: "0 auto 24px",
              borderRadius: 16,
              background: "rgba(239,68,68,0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
            }}
            aria-hidden="true"
          >
            ⚠️
          </div>
          <h1 style={{ margin: "0 0 12px", fontSize: 22, fontWeight: 800, color: "#0f172a" }}>
            خطای غیرمنتظره‌ای رخ داد
          </h1>
          <p style={{ margin: "0 0 28px", fontSize: 14, color: "#6b7280" }}>
            بخش اصلی سایت نتوانست بارگذاری شود. لطفاً دوباره تلاش کنید.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              padding: "12px 28px",
              borderRadius: 8,
              border: "none",
              background: "#43abff",
              color: "#ffffff",
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            تلاش مجدد
          </button>
          {error.digest && (
            <p style={{ marginTop: 28, fontSize: 11, color: "#9ca3af" }} dir="ltr">
              کد پیگیری: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}