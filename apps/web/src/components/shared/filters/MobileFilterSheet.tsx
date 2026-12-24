"use client";
import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { useFocusTrap } from "@/hooks/use-focus-trap";
import type { MobileFilterSheetProps } from "./types";
import ModalCloseButton from "../common/ModalCloseButton";

export default function MobileFilterSheet({
  open, onClose, title = "فیلترها", resultCount, resultLabel = "نمایش نتایج", children,
}: MobileFilterSheetProps) {
  useScrollLock(open);
  const panelRef = useFocusTrap<HTMLDivElement>(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
            className="fixed inset-0 z-[900] bg-black/50 backdrop-blur-sm" />

          <motion.div
            ref={panelRef}
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            role="dialog" aria-modal="true" aria-label={title}
            className="fixed inset-x-0 bottom-0 z-[901] flex max-h-[92dvh] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl">

            <div className="shrink-0 border-b border-border bg-bg-sec">
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border" />
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-5 w-5 text-primary" />
                  <span className="text-[15px] font-bold text-text-strong">{title}</span>
                </div>
                <ModalCloseButton onClick={onClose} />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>

            <div className="shrink-0 border-t border-border bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button onClick={onClose}
                className="h-12 w-full cursor-pointer rounded-xl bg-primary text-[14px] font-bold text-white transition hover:bg-primary-dark">
                {resultCount !== undefined ? `نمایش ${faDigits(resultCount)} ${resultLabel}` : resultLabel}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
