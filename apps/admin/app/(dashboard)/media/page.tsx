"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Copy, ImagePlus, Search, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/dashboard/panel"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { apiError } from "@/lib/tours-api"
import { listMedia, uploadMediaFile, deleteMedia, type MediaItem } from "@/lib/media-api"
import { faNum } from "@/lib/jalali"

export default function MediaPage() {
  const { toast } = useToast()
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)

  const load = () => { setLoading(true); listMedia().then(setItems).catch(() => setItems([])).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])

  const filtered = useMemo(() => items.filter(i => !q.trim() || i.name.includes(q.trim())), [items, q])

  const onUpload = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    try { for (const f of Array.from(files)) await uploadMediaFile(f); toast({ title: "آپلود شد" }); load() }
    catch (e) { toast({ title: "آپلود ناموفق", description: apiError(e), variant: "destructive" }) }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = "" }
  }
  const copy = (url: string) => { navigator.clipboard.writeText(url); toast({ title: "URL کپی شد" }) }
  const remove = async (key: string) => { try { await deleteMedia(key); load() } catch (e) { toast({ title: "حذف ناموفق", description: apiError(e), variant: "destructive" }) } }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">گالری رسانه</h1>
          <p className="mt-1 text-sm text-muted-foreground">آپلود و مدیریت تصاویر تور، دسته‌بندی و مقاصد</p>
        </div>
        <Button disabled={busy} onClick={() => fileRef.current?.click()} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark">
          <Upload className="ml-2 h-4 w-4" />{busy ? "در حال آپلود..." : "آپلود تصویر"}
        </Button>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={e => onUpload(e.target.files)} />
      </div>

      <Panel title="رسانه‌ها" description={`${faNum(filtered.length)} فایل`}
        action={
          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="جستجوی نام..." value={q} onChange={e => setQ(e.target.value)} className="h-10 w-56 pr-10" />
          </div>
        }>
        {loading ? (
          <p className="py-16 text-center text-sm text-muted-foreground">در حال بارگذاری...</p>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <ImagePlus className="mx-auto mb-3 h-12 w-12 opacity-40" />
            <p className="text-sm">رسانه‌ای نیست — «آپلود تصویر» را بزنید.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
            {filtered.map(it => (
              <div key={it.key} className="group overflow-hidden rounded-lg border border-border bg-card">
                <div className="relative aspect-square overflow-hidden bg-muted/40">
                  <img src={it.url} alt={it.name} className="h-full w-full object-cover transition group-hover:scale-105" />
                  <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/50 p-1.5 opacity-0 transition group-hover:opacity-100">
                    <button type="button" onClick={() => copy(it.url)} className="rounded p-1 text-white hover:bg-white/20" title="کپی URL"><Copy className="h-4 w-4" /></button>
                    <button type="button" onClick={() => remove(it.key)} className="rounded p-1 text-white hover:bg-destructive" title="حذف"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="p-2">
                  <p className="truncate font-mono text-[10px] text-muted-foreground" dir="ltr">{it.name}</p>
                  <Badge variant="secondary" className="mt-1 text-[10px]">{faNum(Math.round(it.size / 1024))} KB</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}
