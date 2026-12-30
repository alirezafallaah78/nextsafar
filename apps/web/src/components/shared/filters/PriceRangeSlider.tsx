"use client";
import { useCallback, useRef, useState } from "react";
import { faDigits } from "@/lib/api/hotels";

interface Props {
  min: number;
  max: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  step?: number;
}

export default function PriceRangeSlider({ min, max, value, onChange, step = 500_000 }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<"min" | "max" | null>(null);
  const span = Math.max(1, max - min);
  const pct = (v: number) => Math.max(0, Math.min(100, ((v - min) / span) * 100));

  const valueAt = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return min;
    const r = el.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (r.right - clientX) / r.width)); // RTL
    const raw = min + p * span;
    return Math.max(min, Math.min(max, Math.round(raw / step) * step));
  }, [min, max, span, step]);

  const apply = (handle: "min" | "max", v: number) => {
    if (handle === "min") onChange([Math.min(v, value[1] - step), value[1]]);
    else onChange([value[0], Math.max(v, value[0] + step)]);
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const v = valueAt(e.clientX);
    const handle: "min" | "max" = Math.abs(v - value[0]) <= Math.abs(v - value[1]) ? "min" : "max";
    setDragging(handle);
    e.currentTarget.setPointerCapture(e.pointerId);
    apply(handle, v);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => { if (dragging) apply(dragging, valueAt(e.clientX)); };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const key = (handle: "min" | "max") => (e: React.KeyboardEvent) => {
    const cur = handle === "min" ? value[0] : value[1];
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); apply(handle, cur - step); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); apply(handle, cur + step); }
  };

  return (
    <div className="select-none">
      <div ref={trackRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        className="relative h-11 touch-none cursor-pointer">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-bg-sec" />
        <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-primary"
          style={{ right: `${pct(value[0])}%`, left: `${100 - pct(value[1])}%` }} />
        {(["min", "max"] as const).map((h) => (
          <button key={h} type="button" role="slider"
            aria-label={h === "min" ? "حداقل قیمت" : "حداکثر قیمت"}
            aria-valuemin={min} aria-valuemax={max} aria-valuenow={h === "min" ? value[0] : value[1]}
            onKeyDown={key(h)}
            className={`absolute top-1/2 grid h-7 w-7 -translate-y-1/2 translate-x-1/2 place-items-center rounded-full border-2 border-primary bg-white shadow transition-transform ${dragging === h ? "scale-110" : ""}`}
            style={{ right: `${pct(h === "min" ? value[0] : value[1])}%` }}>
            <span className="h-2 w-2 rounded-full bg-primary" />
          </button>
        ))}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[12px] tabular-nums text-text-muted">
        <span className="truncate">{faDigits(value[0].toLocaleString("en-US"))}</span>
        <span className="truncate">{faDigits(value[1].toLocaleString("en-US"))}</span>
      </div>
    </div>
  );
}
