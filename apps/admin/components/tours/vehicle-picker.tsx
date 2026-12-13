"use client";
import { useEffect, useState } from "react";
import { Ship, Train, Search, X, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { listVehicles, type Vehicle } from "@/lib/tours-api";

interface Props { open: boolean; onClose: () => void; onPick: (v: Vehicle) => void; excludeId?: string | null; title?: string }

export function VehiclePicker({ open, onClose, onPick, excludeId, title }: Props) {
  const [kind, setKind] = useState<"SHIP" | "TRAIN">("SHIP");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Vehicle[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => { setBusy(true); try { setRows(await listVehicles(kind)); } catch { setRows([]); } finally { setBusy(false); } }, 200);
    return () => clearTimeout(t);
  }, [open, kind, q]);

  if (!open) return null;
  const filtered = rows.filter((v) => v.id !== excludeId && (!q || `${v.name} ${v.nameEn ?? ""} ${v.slug} ${v.operator ?? ""}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="mb-5 rounded-lg border border-primary/30 bg-primary/5 p-4">
      <div className="mb-3 flex items-center gap-2">
        {title && <span className="shrink-0 text-xs font-bold text-primary">{title}</span>}
        <Select value={kind} onChange={(e) => setKind(e.target.value as any)} className="w-28 text-xs">
          <option value="SHIP">کشتی</option><option value="TRAIN">قطار</option>
        </Select>
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو..." className="pr-10" />
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
      </div>
      <div className="max-h-72 space-y-1.5 overflow-y-auto">
        {busy ? <p className="py-4 text-center text-sm text-muted-foreground">در حال جستجو...</p>
          : filtered.length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">وسیله‌ای یافت نشد — ابتدا از بخش «ناوگان» اضافه کنید.</p>
          : filtered.map((v) => (
            <button key={v.id} type="button" onClick={() => { onPick(v); onClose(); }}
              className="flex w-full items-center gap-3 rounded-md border border-border bg-card p-2 text-right transition hover:border-primary">
              {v.featuredImage
                ? <img src={v.featuredImage} alt="" className="h-10 w-14 rounded object-cover" />
                : <div className="flex h-10 w-14 items-center justify-center rounded bg-muted">{v.kind === "SHIP" ? <Ship className="h-4 w-4 text-muted-foreground" /> : <Train className="h-4 w-4 text-muted-foreground" />}</div>}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">{v.name}</p>
                <p className="text-xs text-muted-foreground">{[v.operator, v.kind === "SHIP" ? "کشتی" : "قطار"].filter(Boolean).join(" · ")}</p>
              </div>
              {!!v.stars && <span className="flex items-center gap-0.5 text-xs text-muted-foreground"><Star className="h-3 w-3 fill-primary text-primary" />{v.stars}</span>}
              <Badge variant="success">انتخاب</Badge>
            </button>
          ))}
      </div>
    </div>
  );
}
