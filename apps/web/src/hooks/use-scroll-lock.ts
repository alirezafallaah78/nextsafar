import { useEffect } from "react";

/* ═══ قفل اسکرول.reference-counted ═══
   چند overlay همزمان (منو + شیت + مودال) دیگر overflow یکدیگر را clobber نمی‌کنند.
   عرض اسکرول‌بار جبران می‌شود تا layout shift رخ ندهد. */
let lockCount = 0;
let prevOverflow = "";
let prevPaddingRight = "";

export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;

    if (lockCount === 0) {
      prevOverflow = document.body.style.overflow;
      prevPaddingRight = document.body.style.paddingRight;
      const scrollbar = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    }
    lockCount++;

    return () => {
      lockCount--;
      if (lockCount === 0) {
        document.body.style.overflow = prevOverflow;
        document.body.style.paddingRight = prevPaddingRight;
      }
    };
  }, [locked]);
}