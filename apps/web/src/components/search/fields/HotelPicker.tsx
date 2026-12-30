/**
 * HotelPicker — انتخاب کشور / شهر / نام هتل برای فرم جستجوی هتل
 * منابع: دیتاست استاتیک شهرها/کشورها + کاتالوگ هتل Core (بدون پست مقصد گردشگری)
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Globe2, MapPin, Search } from "lucide-react";
import { coreFetch } from "@/lib/api/core-client";
import type { CityValue } from "./CityPicker";

export type HotelPick = CityValue & { kind?: "country" | "city" | "hotel"; slug?: string };

let locCache: { cities: HotelPick[]; countries: HotelPick[] } | null = null;

async function loadLocations() {
  if (locCache) return locCache;
  try {
    const res = await fetch("/data/cities.json");
    if (!res.ok) throw new Error("load failed");
    const data: any[] = await res.json();
    const cities: HotelPick[] = data.map((c) => ({ label: c.name_fa, sub: c.country_fa, kind: "city" }));
    const seen = new Set<string>();
    const countries: HotelPick[] = [];
    for (const c of data) {
      const k = c.country_fa;
      if (!k || seen.has(k)) continue;
      seen.add(k);
      countries.push({ label: k, sub: "کشور", kind: "country" });
    }
    locCache = { cities, countries };
    return locCache;
  } catch {
    locCache = { cities: [], countries: [] };
    return locCache;
  }
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").replace(/ي/g, "ی").replace(/ك/g, "ک");

export default function HotelPicker({
  value,
  onChange,
  placeholder = "کشور، شهر یا نام هتل",
}: {
  value: HotelPick | null;
  onChange: (v: HotelPick) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [cities, setCities] = useState<HotelPick[]>([]);
  const [countries, setCountries] = useState<HotelPick[]>([]);
  const [hotels, setHotels] = useState<HotelPick[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadLocations().then((l) => { setCities(l.cities); setCountries(l.countries); });
  }, []);

  useEffect(() => {
    if (!open || q.trim().length < 2) { setHotels([]); return; }
    const controller = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await coreFetch(`/hotels?search=${encodeURIComponent(q.trim())}&limit=6`, { signal: controller.signal });
        if (!res.ok) throw 0;
        const json = await res.json();
        const rows = json?.success && Array.isArray(json.data) ? json.data : [];
        setHotels(rows.map((h: any) => ({
          label: h.name,
          code: h.slug,
          slug: h.slug,
          sub: [h.city, h.country].filter(Boolean).join("، ") + " · هتل",
          kind: "hotel" as const,
        })));
      } catch {
        setHotels([]);
      }
    }, 280);
    return () => { clearTimeout(t); controller.abort(); };
  }, [q, open]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const term = norm(q);
  const match = (i: HotelPick) => !term || norm(i.label).includes(term) || norm(i.sub || "").includes(term) || norm(i.code || "").includes(term);
  const fCities = useMemo(() => cities.filter(match).slice(0, 8), [cities, term]);
  const fCountries = useMemo(() => countries.filter(match).slice(0, 5), [countries, term]);
  const fHotels = useMemo(() => hotels.filter(match).slice(0, 6), [hotels, term]);
  const empty = fCities.length === 0 && fCountries.length === 0 && fHotels.length === 0;

  const pick = (o: HotelPick) => { onChange(o); setOpen(false); setQ(""); };

  const Section = ({ title, items, icon: Icon }: { title: string; items: HotelPick[]; icon: any }) =>
    items.length === 0 ? null : (
      <li>
        <p className="px-4 pt-2 pb-1 text-[10px] font-bold text-text-subtle">{title}</p>
        <ul>
          {items.map((o, i) => (
            <li key={`${o.kind}-${o.code || o.label}-${i}`}>
              <button type="button" onClick={() => pick(o)}
                className="w-full text-start px-4 py-2 text-sm hover:bg-primary-50 hover:text-primary-600 cursor-pointer flex items-center gap-2">
                <Icon className="w-3.5 h-3.5 shrink-0 text-text-subtle" />
                <span className="flex flex-col min-w-0">
                  <span className="truncate font-medium text-text-strong">{o.label}</span>
                  {o.sub && <span className="truncate text-[11px] text-text-muted">{o.sub}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </li>
    );

  return (
    <div ref={ref} className="relative w-full">
      <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-500 pointer-events-none" />
      <input
        className="ns-input w-full ps-9"
        placeholder={placeholder}
        value={open ? q : value?.label || ""}
        onFocus={() => { setOpen(true); setQ(""); }}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
      />
      {open && (
        <ul className="absolute top-full inset-x-0 mt-2 bg-white rounded-md border border-border shadow-card-hover overflow-hidden z-40 max-h-80 overflow-y-auto">
          {empty ? (
            <li className="px-4 py-3 text-sm text-text-muted text-center">نتیجه‌ای یافت نشد</li>
          ) : (
            <>
              <Section title="شهرها" items={fCities} icon={MapPin} />
              <Section title="کشورها" items={fCountries} icon={Globe2} />
              <Section title="هتل‌ها" items={fHotels} icon={Building2} />
            </>
          )}
        </ul>
      )}
    </div>
  );
}
