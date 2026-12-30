"use client";

/**
 * Select — دراپ‌داون سفارشیِ یکپارچه با دیزاین‌سایت (جایگزین <select> بومی)
 * سازگار با API بومی: value / onChange(e.target.value) / childrenِ <option> / className / aria-label
 * کیبورد (Arrow/Enter/Esc/Home/End)، کلیک بیرون، RTL، باز شدن خودکار به بالا/پایین.
 */
import {
  useState, useRef, useEffect, useMemo, useCallback,
  Children, isValidElement, type ReactNode,
} from "react";
import { ChevronDown, Check } from "lucide-react";

export interface SelectProps {
  value?: string | number;
  onChange?: (e: { target: { value: string } }) => void;
  className?: string;
  children?: ReactNode;
  disabled?: boolean;
  placeholder?: string;
  id?: string;
  "aria-label"?: string;
}

interface Opt { value: string; label: ReactNode; disabled?: boolean }

export default function Select({
  value, onChange, className = "", children, disabled, placeholder, id, ...rest
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const options = useMemo<Opt[]>(() => {
    const out: Opt[] = [];
    Children.toArray(children).forEach((child) => {
      if (isValidElement(child) && child.type === "option") {
        const p = child.props as any;
        out.push({ value: String(p.value ?? ""), label: p.children, disabled: !!p.disabled });
      }
    });
    return out;
  }, [children]);

  const selected = options.find((o) => o.value === String(value ?? ""));

  const sanitizedClass = className
    .replace(/appearance-none/g, "")
    .replace(/\bpe-(6|7|8|9|10)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open, close]);

  const openMenu = () => {
    if (disabled) return;
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) setDropUp(window.innerHeight - rect.bottom < 300 && rect.top > 300);
    const idx = options.findIndex((o) => o.value === String(value ?? ""));
    setActive(idx >= 0 ? idx : 0);
    setOpen(true);
  };

  useEffect(() => {
    if (open && listRef.current) {
      const el = listRef.current.children[active] as HTMLElement | undefined;
      el?.scrollIntoView({ block: "nearest" });
    }
  }, [active, open]);

  const choose = (o: Opt) => {
    if (o.disabled) return;
    onChange?.({ target: { value: o.value } });
    close();
    btnRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); openMenu(); }
      return;
    }
    switch (e.key) {
      case "Escape": e.preventDefault(); close(); btnRef.current?.focus(); break;
      case "ArrowDown": e.preventDefault(); setActive((a) => Math.min(a + 1, options.length - 1)); break;
      case "ArrowUp": e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); break;
      case "Home": e.preventDefault(); setActive(0); break;
      case "End": e.preventDefault(); setActive(options.length - 1); break;
      case "Enter": case " ": e.preventDefault(); if (options[active]) choose(options[active]); break;
      case "Tab": close(); break;
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={rest["aria-label"]}
        className={`ns-select-trigger inline-flex items-center justify-between gap-2 text-start cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed px-2 ${sanitizedClass}`}
      >
        <span className={`truncate ${selected ? "" : "text-text-subtle"}`}>
          {selected ? selected.label : (placeholder ?? "انتخاب کنید")}
        </span>
        <ChevronDown className={`w-4 h-4 shrink-0 text-text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          aria-label={rest["aria-label"]}
          className={`absolute inset-x-0 z-50 max-h-72 overflow-y-auto bg-white rounded-md border border-border shadow-card-hover py-1 ${dropUp ? "bottom-full mb-2" : "top-full mt-2"}`}
        >
          {options.length === 0 ? (
            <li className="px-4 py-3 text-sm text-text-muted text-center">موردی نیست</li>
          ) : (
            options.map((o, i) => {
              const isSel = o.value === String(value ?? "");
              return (
                <li key={o.value + "-" + i} role="option" aria-selected={isSel}>
                  <button
                    type="button"
                    disabled={o.disabled}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(o)}
                    className={`w-full text-start px-4 py-2.5 text-sm cursor-pointer flex items-center justify-between gap-2 transition-colors disabled:opacity-40 ${
                      isSel ? "bg-primary-50 text-primary-600 font-bold"
                      : i === active ? "bg-primary-50 text-primary-600"
                      : "text-text hover:bg-primary-50 hover:text-primary-600"
                    }`}
                  >
                    <span className="truncate">{o.label}</span>
                    {isSel && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
