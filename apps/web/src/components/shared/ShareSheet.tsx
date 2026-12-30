"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentType, type SVGProps } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Copy, Link2, MessageCircle, MoreHorizontal, Send } from "lucide-react";
import ModalCloseButton from "@/components/shared/common/ModalCloseButton";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { useFocusTrap } from "@/hooks/use-focus-trap";

/* ═══ آیکون‌های برند (SVG داخلی — مستقل از آیکون‌های برند lucide) ═══ */
type IconProps = SVGProps<SVGSVGElement>;

const TelegramIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
  </svg>
);

const WhatsAppIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
  </svg>
);

const XIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
);

const FacebookIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

const LinkedInIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
  </svg>
);

/* ═══ کانال‌های اشتراک‌گذاری — url و text خام می‌گیرند و خودشان encode می‌کنند ═══ */
interface ShareChannel {
  key: string;
  label: string;
  color: string;
  Icon: ComponentType<IconProps>;
  href: (url: string, text: string) => string;
}

const CHANNELS: ShareChannel[] = [
  {
    key: "telegram", label: "تلگرام", color: "#2AABEE", Icon: TelegramIcon,
    href: (u, t) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`,
  },
  {
    key: "whatsapp", label: "واتساپ", color: "#25D366", Icon: WhatsAppIcon,
    href: (u, t) => `https://wa.me/?text=${encodeURIComponent(`${t}\n${u}`)}`,
  },
  {
    key: "eitaa", label: "ایتا", color: "#F57C00", Icon: Send,
    href: (u, t) => `https://eitaa.com/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`,
  },
  {
    key: "bale", label: "بله", color: "#43A047", Icon: MessageCircle,
    href: (u, t) => `https://ble.ir/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`,
  },
  {
    key: "x", label: "ایکس", color: "#0f1419", Icon: XIcon,
    href: (u, t) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`,
  },
  {
    key: "facebook", label: "فیسبوک", color: "#1877F2", Icon: FacebookIcon,
    href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`,
  },
  {
    key: "linkedin", label: "لینکدین", color: "#0A66C2", Icon: LinkedInIcon,
    href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`,
  },
];

/* کپی با فال‌بک برای contextهای ناامن (http روی شبکه محلی) */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** لینک صفحه — نسبی یا مطلق؛ نسبی با origin فعلی مطلق می‌شود */
  url: string;
  title: string;
}

/**
 * شیت اشتراک‌گذاری یکپارچه سایت — موبایل: Bottom Sheet / دسکتاپ: مودال مرکزی
 * کانال‌ها (تلگرام، واتساپ، ایتا، بله، ایکس، فیسبوک، لینکدین) + کپی لینک + Web Share API
 */
export default function ShareSheet({ open, onClose, url, title }: Props) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const copyTimer = useRef<number | null>(null);

  useScrollLock(open);
  const panelRef = useFocusTrap<HTMLDivElement>(open);

  useEffect(() => {
    setMounted(true);
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    return () => { if (copyTimer.current) window.clearTimeout(copyTimer.current); };
  }, []);

  /* بستن با Escape */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const absoluteUrl = useMemo(() => {
    if (/^https?:\/\//i.test(url)) return url;
    if (typeof window === "undefined") return url;
    try { return new URL(url, window.location.origin).href; } catch { return url; }
  }, [url]);

  const openChannel = (href: string) => {
    window.open(href, "_blank", "noopener,noreferrer,width=680,height=620");
    onClose();
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title, url: absoluteUrl });
      onClose();
    } catch {}
  };

  const handleCopy = async () => {
    const ok = await copyText(absoluteUrl);
    if (!ok) return;
    setCopied(true);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          {/* ═══ Backdrop ═══ */}
          <motion.div
            key="share-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[1000] bg-black/55 backdrop-blur-sm"
          />

          {/* ═══ Panel — موبایل: شیت پایین / دسکتاپ: مودال مرکزی ═══ */}
          <motion.div
            key="share-panel"
            initial={{ opacity: 0, y: 48, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-0 z-[1001] flex items-end justify-center sm:items-center sm:p-4"
          >
            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              className="pointer-events-auto w-full rounded-t-2xl border border-border bg-white shadow-modal outline-none sm:max-w-md sm:rounded-2xl sm:shadow-lg"
            >
              {/* دستگیره شیت (موبایل) */}
              <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border sm:hidden" aria-hidden="true" />

              {/* هدر */}
              <div className="flex items-start justify-between gap-3 px-5 pt-4 sm:pt-5">
                <div className="min-w-0">
                  <h2 id={titleId} className="text-sm font-extrabold text-text-strong md:text-base">اشتراک‌گذاری</h2>
                  <p className="mt-1 truncate text-[11px] text-text-muted md:text-xs">{title}</p>
                </div>
                <ModalCloseButton onClick={onClose} />
              </div>

              <div className="px-5 pt-4 pb-[max(20px,env(safe-area-inset-bottom))] sm:pb-6">
                {/* کانال‌ها */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  {CHANNELS.map((c) => {
                    const Icon = c.Icon;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => openChannel(c.href(absoluteUrl, title))}
                        title={`اشتراک‌گذاری در ${c.label}`}
                        className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 transition hover:bg-bg-sec"
                      >
                        <span
                          className="flex h-12 w-12 items-center justify-center rounded-full text-white shadow-sm transition-transform duration-200 group-hover:scale-110"
                          style={{ backgroundColor: c.color }}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="text-[10px] font-bold text-text-muted transition group-hover:text-text-strong">{c.label}</span>
                      </button>
                    );
                  })}

                  {/* اشتراک‌گذاری سیستمی — فقط در مرورگرهای پشتیبان (عمدتاً موبایل) */}
                  {canNativeShare && (
                    <button
                      type="button"
                      onClick={handleNativeShare}
                      title="اشتراک‌گذاری با سایر برنامه‌ها"
                      className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 transition hover:bg-bg-sec"
                    >
                      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-bg-sec text-text-muted transition-transform duration-200 group-hover:scale-110">
                        <MoreHorizontal className="h-5 w-5" />
                      </span>
                      <span className="text-[10px] font-bold text-text-muted transition group-hover:text-text-strong">بیشتر</span>
                    </button>
                  )}
                </div>

                {/* کپی لینک */}
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-bg-sec/70 p-1.5 ps-3">
                  <Link2 className="h-4 w-4 shrink-0 text-text-subtle" aria-hidden="true" />
                  <span dir="ltr" className="min-w-0 flex-1 truncate text-start text-[11px] text-text-muted">{absoluteUrl}</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold text-white transition-all ${
                      copied ? "bg-success" : "bg-primary hover:bg-primary-dark"
                    }`}
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "کپی شد" : "کپی لینک"}
                  </button>
                </div>
                <p aria-live="polite" className="sr-only">{copied ? "لینک کپی شد" : ""}</p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}