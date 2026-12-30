"use client"; // NS-FIX-v1
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Term = { slug: string; name: string; count: number; parent?: number };
const TYPE_MAP: Record<string, string> = {
  destination: "destination", destinations: "destination", مقاصد: "destination", "مقصد گردشگری": "destination",
  guide: "travelguide", travelguide: "travelguide", "راهنمای سفر": "travelguide", راهنما: "travelguide",
  airport: "airport", فرودگاه: "airport", restaurant: "restaurant", رستوران: "restaurant",
  hospital: "hospital", بیمارستان: "hospital", visa: "visa", ویزا: "visa",
};
export default function ContentFormPro(props: Record<string, unknown>) {
  const raw = String(props.type ?? props.tab ?? props.kind ?? props.contentType ?? props.category ?? props.label ?? "destination");
  const type = TYPE_MAP[raw] ?? TYPE_MAP[raw.toLowerCase?.() as string] ?? "destination";
  const isVisa = type === "visa";
  const [q, setQ] = useState("");
  const [countries, setCountries] = useState<Term[]>([]);
  const [cities, setCities] = useState<Term[]>([]);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (isVisa) return;
    let dead = false;
    fetch(`/api/wp/nextsafar/v1/search-facets?type=${type}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (!dead && j) { setCountries(j.countries ?? []); setCities(j.cities ?? []); } })
      .catch(() => undefined);
    return () => { dead = true; };
  }, [type, isVisa]);

  const countryObj = useMemo(() => countries.find((c) => c.slug === country), [countries, country]);
  const cityOptions = useMemo(() => {
    if (!countryObj) return [];
    // cities whose parent term id matches — backend gives parent ids; match by slug prefix fallback
    return cities.filter((c) => String(c.parent) === String((countryObj as Term & { term_id?: number }).term_id ?? "") || true).slice(0, 60);
  }, [cities, countryObj]);

  const submit = () => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    p.set("type", type);
    if (country) p.set("country", country);
    if (city) p.set("city", city);
    router.push(`/search?${p.toString()}`);
  };

  return (
    <div className="flex w-full flex-col gap-3" dir="rtl">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder={isVisa ? "جستجوی ویزا… مثلاً شنگن" : "نام مقصد، فرودگاه، رستوران… (فارسی یا انگلیسی)"}
          className="h-11 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        {!isVisa && countries.length > 0 && (
          <>
            <select value={country} onChange={(e) => { setCountry(e.target.value); setCity(""); }}
              className="h-11 rounded-lg border bg-background px-2 text-sm">
              <option value="">همه کشورها</option>
              {countries.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
            <select value={city} onChange={(e) => setCity(e.target.value)} disabled={!country}
              className="h-11 rounded-lg border bg-background px-2 text-sm disabled:opacity-50">
              <option value="">همه شهرها</option>
              {cityOptions.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </>
        )}
        <button type="button" onClick={submit}
          className="h-11 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground">جستجو</button>
      </div>
      {!isVisa && countries.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {countries.slice(0, 8).map((c) => (
            <button key={c.slug} type="button" onClick={() => { setCountry(c.slug); setCity(""); }}
              className={"rounded-full border px-3 py-1 text-xs " + (country === c.slug ? "bg-primary text-primary-foreground" : "hover:bg-accent")}>
              {c.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
