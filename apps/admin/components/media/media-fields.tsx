"use client"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ImagePlus, Trash2, Star, X, Upload, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { apiError } from "@/lib/tours-api"
import { listMedia, uploadMediaFile, deleteMedia, type MediaItem } from "@/lib/media-api"
import { cn } from "@/lib/utils"

function MediaModal({ open, onClose, onPick, multi }: { open: boolean; onClose: () => void; onPick: (urls: string[]) => void; multi?: boolean }) {
  const { toast } = useToast()
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(false)
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = () => { setLoading(true); listMedia().then(setItems).catch(() => setItems([])).finally(() => setLoading(false)) }
  useEffect(() => { if (open) { setSel(new Set()); load() } }, [open])

  const onUpload = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    try {
      const added: string[] = []
      for (const f of Array.from(files)) { const it = await uploadMediaFile(f); added.push(it.url) }
      toast({ title: "آپلود شد" }); load()
      if (!multi) { onPick(added); onClose() } else setSel(s => new Set(Array.from(s).concat(added)))
    } catch (e) { toast({ title: "آپلود ناموفق", description: apiError(e), variant: "destructive" }) }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = "" }
  }
  const toggle = (url: string) => setSel(s => { const n = new Set(s); n.has(url) ? n.delete(url) : n.add(url); return n })
  const clickItem = (url: string) => { if (multi) toggle(url); else { onPick([url]); onClose() } }
  const remove = async (key: string) => { try { await deleteMedia(key); load() } catch (e) { toast({ title: "حذف ناموفق", description: apiError(e), variant: "destructive" }) } }

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-border bg-card shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border p-4">
          <h3 className="font-bold text-foreground">گالری رسانه</h3>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}><Upload className="ml-1 h-4 w-4" />{busy ? "در حال آپلود..." : "آپلود تصویر"}</Button>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple={multi} className="hidden" onChange={e => onUpload(e.target.files)} />
        </div>
        <div className="max-h-[420px] overflow-y-auto p-4">
          {loading ? <p className="py-10 text-center text-sm text-muted-foreground">در حال بارگذاری...</p>
            : items.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">رسانه‌ای نیست — «آپلود تصویر» را بزنید.</p>
            : <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {items.map(it => (
                <div key={it.key} className="group relative">
                  <button type="button" onClick={() => clickItem(it.url)} className={cn("block w-full overflow-hidden rounded-md border-2 aspect-square", sel.has(it.url) ? "border-primary" : "border-border hover:border-primary/50")}>
                    <img src={it.url} alt={it.name} className="h-full w-full object-cover" />
                    {sel.has(it.url) && <span className="absolute right-1 top-1 rounded-full bg-primary p-0.5 text-primary-foreground"><Check className="h-3 w-3" /></span>}
                  </button>
                  <button type="button" onClick={() => remove(it.key)} className="absolute left-1 top-1 hidden rounded-md bg-destructive p-1 text-white group-hover:block"><Trash2 className="h-3 w-3" /></button>
                </div>
              ))}
            </div>}
        </div>
        {multi && <div className="flex justify-end border-t border-border p-3"><Button size="sm" disabled={sel.size === 0} onClick={() => { onPick(Array.from(sel)); onClose() }}>افزودن {sel.size > 0 ? `(${sel.size})` : ""}</Button></div>}
      </div>
    </div>, document.body)
}

export function ImageField({ value, onChange, label }: { value?: string | null; onChange: (v: string | null) => void; label?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="space-y-1.5">
      {label && <Label className="text-xs font-bold text-muted-foreground">{label}</Label>}
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-5 w-5 text-muted-foreground" />}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>انتخاب / آپلود</Button>
          {value && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => onChange(null)}>حذف</Button>}
        </div>
      </div>
      <MediaModal open={open} onClose={() => setOpen(false)} onPick={(u) => onChange(u[0] ?? null)} />
    </div>
  )
}

export function GalleryField({ value, onChange, label }: { value?: string[] | null; onChange: (v: string[]) => void; label?: string }) {
  const [open, setOpen] = useState(false)
  const arr = Array.isArray(value) ? value : []
  const setCover = (i: number) => onChange([arr[i], ...arr.filter((_, x) => x !== i)])
  const remove = (i: number) => onChange(arr.filter((_, x) => x !== i))
  return (
    <div className="space-y-1.5">
      {label && <Label className="text-xs font-bold text-muted-foreground">{label}</Label>}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {arr.map((url, i) => (
          <div key={url + i} className="group relative aspect-square overflow-hidden rounded-md border border-border">
            <img src={url} alt="" className="h-full w-full object-cover" />
            {i === 0 && <span className="absolute right-1 top-1 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">کاور</span>}
            <div className="absolute inset-x-0 bottom-0 hidden justify-center gap-1 bg-black/50 p-1 group-hover:flex">
              {i !== 0 && <button type="button" title="کاور" onClick={() => setCover(i)} className="rounded p-1 text-white hover:bg-white/20"><Star className="h-3.5 w-3.5" /></button>}
              <button type="button" title="حذف" onClick={() => remove(i)} className="rounded p-1 text-white hover:bg-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setOpen(true)} className="flex aspect-square items-center justify-center rounded-md border-2 border-dashed border-border text-muted-foreground hover:border-primary/50 hover:text-primary"><ImagePlus className="h-6 w-6" /></button>
      </div>
      <p className="text-[11px] text-muted-foreground">اولین تصویر کاور تور است و در فرانت نمایش داده می‌شود.</p>
      <MediaModal open={open} onClose={() => setOpen(false)} multi onPick={(u) => onChange([...arr, ...u])} />
    </div>
  )
}

export function ImageSlot({ value, onChange, label }: { value?: string | null; onChange: (v: string | null) => void; label?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="space-y-1.5">
      {label && <Label className="text-xs font-bold text-muted-foreground">{label}</Label>}
      <div className="relative h-10 w-10">
        <button type="button" onClick={() => setOpen(true)} title={label}
          className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40 hover:border-primary/50">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-4 w-4 text-muted-foreground" />}
        </button>
        {value && <button type="button" onClick={() => onChange(null)} className="absolute -left-1.5 -top-1.5 rounded-full bg-destructive p-0.5 text-white"><X className="h-3 w-3" /></button>}
      </div>
      <MediaModal open={open} onClose={() => setOpen(false)} onPick={(u) => onChange(u[0] ?? null)} />
    </div>
  )
}
