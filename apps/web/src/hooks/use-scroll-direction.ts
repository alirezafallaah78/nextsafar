"use client";
import { useEffect, useState } from "react";

export type ScrollDirection = "up" | "down";

/** جهت اسکرول + موقعیت عمودی، با throttle روی requestAnimationFrame */
export function useScrollDirection() {
  const [state, setState] = useState<{ direction: ScrollDirection; y: number }>({
    direction: "up",
    y: 0,
  });

  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      const delta = y - last;
      last = y;
      ticking = false;
      setState((prev) => {
        const direction = delta > 0 ? "down" : delta < 0 ? "up" : prev.direction;
        return prev.y === y && prev.direction === direction ? prev : { direction, y };
      });
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return state;
}