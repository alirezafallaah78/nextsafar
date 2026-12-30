"use client";

import { useState } from "react";
import { Heart, Share2 } from "lucide-react";
import { useFavorites } from "@/lib/favorites";
import ShareSheet from "@/components/shared/ShareSheet";

interface Props {
  source: string;
  id: number | string;
  title: string;
  image?: string | null;
  /** لینک صفحه برای ذخیره در علاقه‌مندی‌ها (نسبی یا مطلق) */
  url: string;
  /** لینک کانونیکال مطلق برای اشتراک‌گذاری (اختیاری — مثل صفحات مقاله) */
  shareUrl?: string;
  className?: string;
}

/**
 * اکشن‌های یکپارچه صفحات جزئیات (هتل، مقصد، راهنمای سفر، خبر)
 * ذخیره: store یکپارچه علاقه‌مندی‌ها / اشتراک‌گذاری: ShareSheet (کانال‌ها + کپی لینک + Web Share)
 */
export default function DetailActions({ source, id, title, image, url, shareUrl, className = "" }: Props) {
  const { has, toggle } = useFavorites();
  const [shareOpen, setShareOpen] = useState(false);
  const key = `${source}-${id}`;
  const isFavorite = has(key);

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        aria-pressed={isFavorite}
        onClick={() => toggle(key, { source, title, image: image ?? null, url })}
        className={`inline-flex cursor-pointer items-center gap-2 px-4 py-2 rounded-md text-xs font-bold transition-all ${
          isFavorite
            ? "bg-danger text-white shadow-md hover:bg-danger-dark"
            : "border border-border text-text hover:border-danger/40 hover:text-danger hover:bg-danger/5"
        }`}
      >
        <Heart className={`w-4 h-4 ${isFavorite ? "fill-white" : ""}`} />
        {isFavorite ? "ذخیره شده" : "ذخیره"}
      </button>

      <button
        type="button"
        onClick={() => setShareOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={shareOpen}
        className="inline-flex cursor-pointer items-center gap-2 px-4 py-2 rounded-md border border-border text-xs font-bold text-text hover:border-primary-light hover:text-primary hover:bg-primary-lightest/30 transition-all"
      >
        <Share2 className="w-4 h-4" />
        اشتراک‌گذاری
      </button>

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        url={shareUrl ?? url}
        title={title}
      />
    </div>
  );
}