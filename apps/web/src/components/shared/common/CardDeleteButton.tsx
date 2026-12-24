"use client";

import { Trash2 } from "lucide-react";

interface CardDeleteButtonProps {
  onClick: () => void;
  className?: string;
  ariaLabel?: string;
  title?: string;
}

/**
 * دکمه حذف یکپارچه — هم‌خانواده ModalCloseButton و FavoriteButton
 * استایل: حاشیه روشن، هاور قرمز ملایم (مثل دکمه بستن مرجع سایت)
 */
export default function CardDeleteButton({
  onClick,
  className = "",
  ariaLabel = "حذف",
  title = "حذف",
}: CardDeleteButtonProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      aria-label={ariaLabel}
      title={title}
      className={`w-8 h-8 rounded-md border border-border bg-white text-text-muted hover:border-danger/40 hover:text-danger hover:bg-danger/5 flex items-center justify-center transition cursor-pointer shrink-0 ${className}`}
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}
