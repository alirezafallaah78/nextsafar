"use client";
import { useEffect, useState } from "react";

/** تشخیص باز بودن کیبورد مجازی از طریق visualViewport */
export function useKeyboardOpen(threshold = 150) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => setOpen(window.innerHeight - vv.height > threshold);
    onResize();
    vv.addEventListener("resize", onResize);
    return () => vv.removeEventListener("resize", onResize);
  }, [threshold]);

  return open;
}