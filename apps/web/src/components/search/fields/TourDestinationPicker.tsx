/**
 * TourDestinationPicker — انتخاب مقصد تور از درخت مقاصد Core (کشور/شهر)
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, X } from "lucide-react";
import { coreFetch } from "@/lib/api/core-client";
import type { CityValue } from "./CityPicker";

interface DestNode {
  id: string;
  name: string;
  slug: string;
  tourCount?: number;
  children?: DestNode[];
}

let destCache: CityValue[] | null = null;

async function loadTourDestinations(): Promise<CityValue[]> {
  if (destCache) return destCache;
  try {
    const res = await coreFetch("/tours/destinations");
    if (!res.ok) throw new Error("fetch failed");
    const json = await res.json();
    const countries: DestNode[] =
      json?.success && Array.isArray(json.data) ? json.data : [];
    const out: CityValue[] = [];
    for (const c of countries) {
      if ((c.tourCount ?? 0) > 0) {
        out.push({ label: c.name, code: c.slug, sub: "همه شهرهای این کشور" });
      }
      for (const k of c.children ?? []) {
        if ((k.tourCount ?? 0) > 0) {
          out.push({ label: k.name, code: k.slug, sub: c.name });
        }
      }
    }
    destCache = out;
    return out;
  } catch {
    destCache = [];
    return [];
  }
}

export default function TourDestinationPicker({
  value,
  onChange,
  placeholder = "مقصد تور (کشور / شهر)",
}: {
  value: CityValue | null;
  onChange: (v: CityValue | null) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<CityValue[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadTourDestinations().then(setItems);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return items.slice(0, 60);
    return items
      .filter(
        (i) =>
          i.label.toLowerCase().includes(term) ||
          i.code?.toLowerCase().includes(term) ||
          i.sub?.toLowerCase().includes(term),
      )
      .slice(0, 60);
  }, [q, items]);

  return (
    <div ref={ref} className="relative w-full">
      <MapPin className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-500 pointer-events-none" />
      <input
        className="ns-input w-full ps-9 pe-8"
        placeholder={placeholder}
        value={open ? q : value?.label || ""}
        onFocus={() => { setOpen(true); setQ(""); }}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
      />
      {!open && value && (
        <button
          type="button"
          aria-label="پاک کردن مقصد"
          className="absolute end-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-text-muted hover:bg-bg-sec"
          onClick={() => onChange(null)}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      {open && (
        <ul className="absolute top-full inset-x-0 mt-2 bg-white rounded-md border border-border shadow-card-hover overflow-hidden z-40 max-h-72 overflow-y-auto">
          <li>
            <button
              type="button"
              onClick={() => { onChange(null); setOpen(false); }}
              className="w-full text-start px-4 py-2.5 text-sm text-text-muted hover:bg-bg-sec"
            >
              همه مقصدها
            </button>
          </li>
          {filtered.length === 0 ? (
            <li className="px-4 py-3 text-sm text-text-muted text-center">مقصدی یافت نشد</li>
          ) : (
            filtered.map((o) => (
              <li key={o.code}>
                <button
                  type="button"
                  onClick={() => { onChange(o); setOpen(false); }}
                  className="w-full text-start px-4 py-2.5 hover:bg-bg-sec"
                >
                  <span className="block text-sm font-medium text-text-strong">{o.label}</span>
                  {o.sub && <span className="block text-xs text-text-muted">{o.sub}</span>}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
