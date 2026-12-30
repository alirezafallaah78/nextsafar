"use client";
import Select from "@/components/ui/Select";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ChevronDown, Minus, Plus, Stamp, X, Users } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useAuthModal } from "@/lib/auth/AuthModalProvider";
import { useDockExclusiveSlot } from "@/components/layout/MobileDock/use-mobile-dock";
import type { VisaBookingRow } from "@/types/visa";

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(n);
const rowLabel = (r: VisaBookingRow) =>
  `${r.type || "ویزا"}${r.duration ? ` — ${r.duration}` : ""}${r.person ? ` — ${r.person}` : ""}`;

/* ویجت مستقل — بدون اشتراک element بین دو مکان (رفع hydration mismatch) */
function BookWidget({
  rows, selected, onSelect, adults, children, setAdults, setChildren, paxOpen, setPaxOpen, canBook, onBook,
}: {
  rows: VisaBookingRow[]; selected: string; onSelect: (v: string) => void;
  adults: number; children: number; setAdults: (n: number) => void; setChildren: (n: number) => void;
  paxOpen: boolean; setPaxOpen: (v: boolean) => void; canBook: boolean; onBook: () => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block text-[12px] font-bold text-text-muted">نوع ویزا</label>
        <div className="relative">
          <Select value={selected} onChange={(e) => onSelect(e.target.value)} className="ns-input !h-12 w-full appearance-none pe-10 text-[13px] font-bold">
            <option value="">انتخاب نوع ویزا</option>
            {rows.map((r, i) => (<option key={i} value={String(i)}>{rowLabel(r)}</option>))}
          </Select>
          
        </div>
      </div>

      <div>
        <label className="mb-1 block text-[12px] font-bold text-text-muted">تعداد نفرات</label>
        <button type="button" onClick={() => setPaxOpen(!paxOpen)} className="ns-input !h-12 flex w-full items-center justify-between text-[13px] font-bold">
          <span className="flex items-center gap-2"><Users className="h-4 w-4 text-visa" />{fa(adults)} بزرگسال{children > 0 ? `، ${fa(children)} کودک` : ""}</span>
          <ChevronDown className={`h-4 w-4 text-text-muted transition ${paxOpen ? "rotate-180" : ""}`} />
        </button>
        {paxOpen && (
          <div className="mt-2 space-y-3 rounded-lg border border-border bg-bg-sec p-3">
            <PaxRow label="بزرگسال" sub="۱۲ سال به بالا" value={adults} min={1} onChange={setAdults} />
            <PaxRow label="کودک" sub="۲ تا ۱۲ سال" value={children} min={0} onChange={setChildren} />
          </div>
        )}
      </div>

      <button type="button" onClick={onBook} disabled={!canBook}
        className="w-full rounded-lg bg-visa px-4 py-3 text-[14px] font-extrabold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
        رزرو ویزا
      </button>
      {!canBook && <p className="text-center text-[11px] text-text-subtle">برای رزرو، ابتدا نوع ویزا را انتخاب کنید</p>}
    </div>
  );
}

function PaxRow({ label, sub, value, min, onChange }: { label: string; sub: string; value: number; min: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between">
      <div><div className="text-[13px] font-bold text-text-strong">{label}</div><div className="text-[11px] text-text-subtle">{sub}</div></div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="flex h-8 w-8 items-center justify-center rounded-md border border-border disabled:opacity-30" aria-label="کمتر"><Minus className="h-4 w-4" /></button>
        <span className="w-6 text-center text-[15px] font-bold tabular-nums">{fa(value)}</span>
        <button type="button" onClick={() => onChange(Math.min(9, value + 1))} className="flex h-8 w-8 items-center justify-center rounded-md border border-border" aria-label="بیشتر"><Plus className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export default function VisaBookingPanel({ slug, rows }: { slug: string; rows: VisaBookingRow[] }) {
  const router = useRouter();
  const { user } = useAuth();
  const { open } = useAuthModal();
  const dockEl = useDockExclusiveSlot("visa-booking");

  const [mounted, setMounted] = useState(false);
  const [selected, setSelected] = useState("");
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [paxOpen, setPaxOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => setMounted(true), []);

  const canBook = selected !== "";

  const navigate = useCallback(() => {
    const p = new URLSearchParams({ v: selected, adults: String(adults), children: String(children) });
    router.push(`/visas/${slug}/book?${p.toString()}`);
  }, [selected, adults, children, slug, router]);

  const handleBook = () => {
    if (!canBook) return;
    if (!user) { setPending(true); open(); return; }
    navigate();
  };

  useEffect(() => { if (pending && user) { setPending(false); navigate(); } }, [pending, user, navigate]);

  useEffect(() => {
    if (!mounted) return;
    document.body.style.overflow = sheetOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [sheetOpen, mounted]);

  const widgetProps = { rows, selected, onSelect: setSelected, adults, children, setAdults, setChildren, paxOpen, setPaxOpen, canBook, onBook: handleBook };

  return (
    <>
      <aside className="hidden lg:block lg:sticky lg:top-[calc(var(--ns-header-offset)+1rem)]">
        <div className="overflow-hidden rounded-lg border border-border/70 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-border bg-bg-sec px-4 py-3">
            <Stamp className="h-4 w-4 text-visa" /><h3 className="text-sm font-extrabold text-text-strong">رزرو ویزا</h3>
          </div>
          <div className="p-4"><BookWidget {...widgetProps} /></div>
        </div>
      </aside>

      {mounted && dockEl && createPortal(
        <button type="button" onClick={() => setSheetOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-visa px-4 py-3 text-[14px] font-extrabold text-white shadow-lg">
          <Stamp className="h-4 w-4" /> رزرو ویزا
        </button>, dockEl)}

      {mounted && sheetOpen && (
        <div className="fixed inset-0 z-[1000] lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSheetOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-lg bg-white p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-text-strong"><Stamp className="h-4 w-4 text-visa" /> رزرو ویزا</h3>
              <button onClick={() => setSheetOpen(false)} aria-label="بستن"><X className="h-5 w-5 text-text-muted" /></button>
            </div>
            <BookWidget {...widgetProps} />
          </div>
        </div>
      )}
    </>
  );
}
