"use client"; // NS-FIX-v1
import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

type Item = { id: string; title: string; subtitle?: string | null; url: string };
type Group = { model: string; label: string; items: Item[] };

const BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "refreshToken";

export function GlobalSearch() {
  const [q, setQ] = useState("");
  const [groups, setGroups] = useState<Group[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abort = useRef<AbortController | null>(null);

  const run = useCallback(async (query: string) => {
    if (query.trim().length < 2) { setGroups([]); return; }
    abort.current?.abort();
    const ctrl = new AbortController(); abort.current = ctrl;
    setLoading(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
      const res = await fetch(`${BASE}/admin/global-search?q=${encodeURIComponent(query.trim())}`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        signal: ctrl.signal,
      });
      const j = await res.json();
      const data = j?.data ?? j;
      setGroups(data?.groups ?? []);
      setOpen(true);
    } catch { /* aborted or network */ } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); inputRef.current?.focus(); }
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("click", onClick); };
  }, []);

  return (
    <div ref={boxRef} className="relative w-full max-w-md" dir="rtl">
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => {
          const v = e.target.value; setQ(v);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => run(v), 300);
        }}
        onFocus={() => { if (groups.length) setOpen(true); }}
        placeholder="جستجو در همه بخش‌ها… (Ctrl+K)"
        className="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      {open && (
        <div className="absolute top-full z-50 mt-2 max-h-96 w-full overflow-auto rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
          {loading && <div className="p-3 text-sm text-muted-foreground">در حال جستجو…</div>}
          {!loading && groups.length === 0 && <div className="p-3 text-sm text-muted-foreground">نتیجه‌ای یافت نشد</div>}
          {groups.map((g) => (
            <div key={g.model} className="mb-2">
              <div className="px-2 py-1 text-xs font-bold text-muted-foreground">{g.label}</div>
              {g.items.map((it) => (
                <button key={g.model + it.id} type="button"
                  onClick={() => { setOpen(false); setQ(""); router.push(it.url); }}
                  className="block w-full rounded-md px-2 py-1.5 text-right text-sm hover:bg-accent">
                  <span className="font-medium">{it.title}</span>
                  {it.subtitle ? <span className="mr-2 text-xs text-muted-foreground">{String(it.subtitle)}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

