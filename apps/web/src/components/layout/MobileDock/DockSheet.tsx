"use client";
import { useEffect, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { useFocusTrap } from "@/hooks/use-focus-trap";
import ModalCloseButton from "@/components/shared/common/ModalCloseButton";

interface DockSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
}

/** شیت پایین استاندارد داک — هماهنگ با الگوی MobileFilterSheet موجود */
export default function DockSheet({ open, onClose, title, subtitle, icon, children }: DockSheetProps) {
  useScrollLock(open);
  const panelRef = useFocusTrap<HTMLDivElement>(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[900] bg-black/50 backdrop-blur-sm"
          />
          <motion.div
            ref={panelRef}
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            role="dialog" aria-modal="true" aria-label={title}
            className="fixed inset-x-0 bottom-0 z-[901] flex max-h-[85dvh] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl"
          >
            <div className="shrink-0 border-b border-border bg-bg-sec">
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border" />
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {icon && <span className="text-primary shrink-0">{icon}</span>}
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-text-strong truncate">{title}</div>
                    {subtitle && <div className="text-[11px] text-text-muted truncate">{subtitle}</div>}
                  </div>
                </div>
                <ModalCloseButton onClick={onClose} />
              </div>
            </div>
            <div className="ns-dock-sheet-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}