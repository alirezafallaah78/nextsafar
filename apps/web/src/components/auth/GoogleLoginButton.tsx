"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { usePathname } from "next/navigation";
import GoogleIcon from "@/components/ui/GoogleIcon";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useAuthModal } from "@/lib/auth/AuthModalProvider";

export default function GoogleLoginButton() {
  const [loading, setLoading] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pathname = usePathname();
  const { refresh } = useAuth();
  const { close } = useAuthModal();
  const popupRef = useRef<Window | null>(null);
  const cleanupRef = useRef<() => void>(() => {});

  useEffect(() => {
    fetch("/api/auth/public-config")
      .then((r) => r.json())
      .then((d) => { if (d?.ok && d.google && d.google.enabled === false) setEnabled(false); })
      .catch(() => {});
    return () => cleanupRef.current();
  }, []);

  const handleClick = () => {
    setError(null);
    setLoading(true);

    const nonce = crypto.randomUUID();
    const next = encodeURIComponent(pathname || "/");
    const origin = window.location.origin;
    const popupUrl = `/api/auth/google/start?next=${next}&popup=${nonce}`;

    const w = window.open(
      popupUrl,
      "ns-google-login",
      "width=520,height=680,menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes",
    );

    /* اگر پنجره مسدود شد → fallback تمام‌صفحه */
    if (!w) {
      window.location.href = `/api/auth/google/start?next=${next}`;
      return;
    }
    popupRef.current = w;
    w.focus();

    function onMessage(ev: MessageEvent) {
      /* امنیت: مبدأ دقیق + همان پنجره + nonce یک‌بارمصرف */
      if (ev.origin !== origin) return;
      if (ev.source !== popupRef.current) return;
      const d = ev.data;
      if (!d || d.type !== "ns:google-auth" || d.nonce !== nonce) return;
      cleanup();
      if (d.ok) {
        refresh().finally(() => {
          close();
          setLoading(false);
        });
      } else {
        setError(d.error || "login_failed");
        setLoading(false);
      }
    }

    const timer = window.setInterval(() => {
      if (popupRef.current && popupRef.current.closed) {
        cleanup();
        setLoading(false);
      }
    }, 500);

    function cleanup() {
      window.removeEventListener("message", onMessage);
      window.clearInterval(timer);
      try { popupRef.current?.close(); } catch {}
      popupRef.current = null;
    }
    cleanupRef.current = cleanup;

    window.addEventListener("message", onMessage);
  };

  if (!enabled) return null;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="flex items-center justify-center gap-3 w-full h-12 rounded-lg border border-border bg-white text-sm font-extrabold text-text-strong hover:bg-bg-sec hover:shadow-sm transition disabled:opacity-60 cursor-pointer"
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin text-primary" /> : <GoogleIcon />}
        ادامه با حساب گوگل
      </button>
      {error && (
        <p className="text-xs text-danger text-center">ورود با گوگل ناموفق بود ({error})</p>
      )}
    </div>
  );
}
