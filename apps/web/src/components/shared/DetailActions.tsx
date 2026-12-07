"use client";

import { useState } from "react";
import { Heart, Share2, Check } from "lucide-react";
import { useFavorites } from "@/lib/favorites";

interface Props {
  source: string;
  id: number | string;
  title: string;
  image?: string | null;
  url: string;
  className?: string;
}

export default function DetailActions({ source, id, title, image, url, className = "" }: Props) {
  const { has, toggle } = useFavorites();
  const [copied, setCopied] = useState(false);
  const key = `${source}-${id}`;
  const isFavorite = has(key);

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : url;
    if (navigator.share) {
      try { await navigator.share({ title, url: shareUrl }); } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      } catch {}
    }
  };

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        aria-pressed={isFavorite}
        onClick={() => toggle(key, { source, title, image: image ?? null, url })}
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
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
        onClick={handleShare}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border text-xs font-bold text-text hover:border-primary-light hover:text-primary hover:bg-primary-lightest/30 transition-all"
      >
        {copied ? <Check className="w-4 h-4 text-success" /> : <Share2 className="w-4 h-4" />}
        {copied ? "کپی شد" : "اشتراک‌گذاری"}
      </button>
    </div>
  );
}