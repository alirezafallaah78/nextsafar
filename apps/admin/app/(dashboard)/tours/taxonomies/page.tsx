"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, ChevronDown, ChevronUp, Globe, MapPin, Pencil, Plus, Tag, Trash2, X } from "lucide-react"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Panel } from "@/components/dashboard/panel"
import { useToast } from "@/hooks/use-toast"
import { faNum } from "@/lib/jalali"
import { apiError } from "@/lib/tours-api"
import { ImageSlot } from "@/components/media/media-fields"
import {
  SLUG_RE, createCategory, createDestination, deleteCategory, deleteDestination,
  listCategories, listDestinations, updateCategory, updateDestination,
  type TourCategory, type TourDestination,
} from "@/lib/tour-taxonomies"

type DeleteTarget = { kind: "category" | "destination"; id: string; name: string }

export default function TourTaxonomiesPage() {
  const { toast } = useToast()
  const [categories, setCategories] = useState<TourCategory[]>([])
  const [destinations, setDestinations] = useState<TourDestination[]>([])
  const [loading, setLoading] = useState(true)

  const [catForm, setCatForm] = useState({ name: "", slug: "", image: "" as string | null, banner: "" as string | null })
  const [editCat, setEditCat] = useState<{ id: string; name: string; slug: string; image: string | null; banner: string | null } | null>(null)
  const [countryForm, setCountryForm] = useState({ name: "", slug: "", isDomestic: false, image: "" as string | null, banner: "" as string | null })
  const [cityForms, setCityForms] = useState<Record<string, { name: string; slug: string; image: string | null; banner: string | null }>>({})
  const [editDest, setEditDest] = useState<{ id: string; name: string; slug: string; isDomestic: boolean; image: string | null; banner: string | null } | null>(null)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { const [c, d] = await Promise.all([listCategories(), listDestinations()]); setCategories(c); setDestinations(d) }
    catch (e) { toast({ title: "خطا در دریافت اطلاعات", description: apiError(e), variant: "destructive" }) }
    finally { setLoading(false) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [load])

  const countries = useMemo(() => destinations.filter(d => d.kind === "COUNTRY" && !d.parentId), [destinations])
  const citiesOf = (id: string) => destinations.filter(d => d.parentId === id)
  const fail = (e: any) => toast({ title: "عملیات ناموفق", description: apiError(e), variant: "destructive" })
  const ok = (t: string) => toast({ title: t })
  const validSlug = (s: string) => { if (!SLUG_RE.test(s)) { toast({ title: "slug نامعتبر", description: "فقط حروف لاتین کوچک، عدد و خط تیره", variant: "destructive" }); return false } return true }

  const addCategory = async () => {
    if (!catForm.name.trim() || !validSlug(catForm.slug)) return
    setBusy(true)
    try { await createCategory({ name: catForm.name.trim(), slug: catForm.slug, image: catForm.image || null, banner: catForm.banner || null }); setCatForm({ name: "", slug: "", image: "", banner: "" }); ok("دسته‌بندی ساخته شد"); load() }
    catch (e) { fail(e) } finally { setBusy(false) }
  }
  const saveCategory = async () => {
    if (!editCat || !validSlug(editCat.slug)) return
    setBusy(true)
    try { await updateCategory(editCat.id, { name: editCat.name, slug: editCat.slug, image: editCat.image, banner: editCat.banner }); setEditCat(null); ok("ذخیره شد"); load() }
    catch (e) { fail(e) } finally { setBusy(false) }
  }
  const addCountry = async () => {
    if (!countryForm.name.trim() || !validSlug(countryForm.slug)) return
    setBusy(true)
    try { await createDestination({ name: countryForm.name.trim(), slug: countryForm.slug, kind: "COUNTRY", isDomestic: countryForm.isDomestic, image: countryForm.image || null, banner: countryForm.banner || null }); setCountryForm({ name: "", slug: "", isDomestic: false, image: "", banner: "" }); ok("کشور ساخته شد"); load() }
    catch (e) { fail(e) } finally { setBusy(false) }
  }
  const addCity = async (countryId: string) => {
    const f = cityForms[countryId]
    if (!f?.name.trim() || !validSlug(f.slug)) return
    setBusy(true)
    try { await createDestination({ name: f.name.trim(), slug: f.slug, kind: "CITY", parentId: countryId, image: f.image || null, banner: f.banner || null }); setCityForms(s => ({ ...s, [countryId]: { name: "", slug: "", image: "", banner: "" } })); setExpanded(s => new Set(s).add(countryId)); ok("شهر اضافه شد"); load() }
    catch (e) { fail(e) } finally { setBusy(false) }
  }
  const saveDest = async () => {
    if (!editDest || !validSlug(editDest.slug)) return
    setBusy(true)
    try { await updateDestination(editDest.id, { name: editDest.name, slug: editDest.slug, isDomestic: editDest.isDomestic, image: editDest.image, banner: editDest.banner }); setEditDest(null); ok("ذخیره شد"); load() }
    catch (e) { fail(e) } finally { setBusy(false) }
  }
  const confirmDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try { deleteTarget.kind === "category" ? await deleteCategory(deleteTarget.id) : await deleteDestination(deleteTarget.id); ok("حذف شد"); setDeleteTarget(null); load() }
    catch (e) { fail(e) } finally { setBusy(false) }
  }
  const toggle = (id: string) => setExpanded(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">دسته‌بندی‌ها و مقاصد تور</h1>
          <p className="mt-1 text-sm text-muted-foreground">نوع تور + سلسله‌مراتب کشور → شهر، همراه عکس کاور و بنر هیرو</p>
        </div>
        <Button asChild variant="outline" className="rounded-sm"><Link href="/tours"><ArrowRight className="ml-2 h-4 w-4" />بازگشت به تورها</Link></Button>
      </div>

      {/* دسته‌بندی‌ها */}
      <Panel title="دسته‌بندی تور (نوع)" description="مثل: لوکس، زیارتی، خانوادگی — هر دسته یک کاور و یک بنر هیرو دارد">
        <div className="mb-4 grid items-end gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_auto_auto_auto]">
          <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">نام</Label>
            <Input value={catForm.name} onChange={e => setCatForm(s => ({ ...s, name: e.target.value }))} placeholder="مثلاً لوکس" /></div>
          <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">Slug (لاتین)</Label>
            <Input dir="ltr" value={catForm.slug} onChange={e => setCatForm(s => ({ ...s, slug: e.target.value.trim() }))} placeholder="luxury" /></div>
          <ImageSlot label="کاور" value={catForm.image} onChange={v => setCatForm(s => ({ ...s, image: v }))} />
          <ImageSlot label="بنر هیرو" value={catForm.banner} onChange={v => setCatForm(s => ({ ...s, banner: v }))} />
          <Button onClick={addCategory} disabled={busy || loading} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark"><Plus className="ml-2 h-4 w-4" />افزودن</Button>
        </div>

        {categories.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">هنوز دسته‌بندی‌ای ساخته نشده.</p> : (
          <div className="divide-y divide-border/60">
            {categories.map(c => (
              <div key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                {editCat?.id === c.id ? (
                  <div className="flex flex-1 flex-wrap items-end gap-2">
                    <Input className="w-40" value={editCat.name} onChange={e => setEditCat({ ...editCat, name: e.target.value })} />
                    <Input className="w-40" dir="ltr" value={editCat.slug} onChange={e => setEditCat({ ...editCat, slug: e.target.value.trim() })} />
                    <ImageSlot label="کاور" value={editCat.image} onChange={v => setEditCat({ ...editCat, image: v })} />
                    <ImageSlot label="بنر" value={editCat.banner} onChange={v => setEditCat({ ...editCat, banner: v })} />
                    <Button size="sm" onClick={saveCategory} disabled={busy} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark">ذخیره</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditCat(null)}><X className="h-4 w-4" /></Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      {c.image ? <img src={c.image} alt="" className="h-9 w-9 rounded-md object-cover" /> : <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10"><Tag className="h-4 w-4 text-primary" /></span>}
                      <span className="text-sm font-bold text-foreground">{c.name}</span>
                      <span className="font-mono text-xs text-muted-foreground" dir="ltr">{c.slug}</span>
                      <Badge variant="secondary">{faNum(c._count?.tours ?? 0)} تور</Badge>
                      {c.banner && <Badge variant="outline">بنر</Badge>}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditCat({ id: c.id, name: c.name, slug: c.slug, image: c.image ?? null, banner: c.banner ?? null })}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleteTarget({ kind: "category", id: c.id, name: c.name })}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </Panel>

      {/* مقاصد */}
      <Panel title="مقاصد تور (کشور → شهر)" description="ابتدا کشور بسازید، سپس شهرها را اضافه کنید — هر کشور/شهر کاور و بنر هیرو دارد">
        <div className="mb-5 grid items-end gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_auto_auto_auto_auto]">
          <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">نام کشور</Label>
            <Input value={countryForm.name} onChange={e => setCountryForm(s => ({ ...s, name: e.target.value }))} placeholder="مثلاً ترکیه" /></div>
          <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">Slug (لاتین)</Label>
            <Input dir="ltr" value={countryForm.slug} onChange={e => setCountryForm(s => ({ ...s, slug: e.target.value.trim() }))} placeholder="turkey" /></div>
          <label className="flex h-10 items-center gap-2 text-sm font-bold text-foreground">
            <input type="checkbox" checked={countryForm.isDomestic} onChange={e => setCountryForm(s => ({ ...s, isDomestic: e.target.checked }))} />داخلی
          </label>
          <ImageSlot label="کاور" value={countryForm.image} onChange={v => setCountryForm(s => ({ ...s, image: v }))} />
          <ImageSlot label="بنر هیرو" value={countryForm.banner} onChange={v => setCountryForm(s => ({ ...s, banner: v }))} />
          <Button onClick={addCountry} disabled={busy || loading} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark"><Plus className="ml-2 h-4 w-4" />افزودن کشور</Button>
        </div>

        {countries.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">هنوز کشوری ساخته نشده.</p> : (
          <div className="space-y-3">
            {countries.map(country => {
              const cities = citiesOf(country.id)
              const open = expanded.has(country.id)
              const cf = cityForms[country.id] ?? { name: "", slug: "", image: "", banner: "" }
              return (
                <div key={country.id} className="rounded-lg border border-border bg-card">
                  <div className="flex items-center justify-between gap-3 p-3">
                    {editDest?.id === country.id ? (
                      <div className="flex flex-1 flex-wrap items-end gap-2">
                        <Input className="w-36" value={editDest.name} onChange={e => setEditDest({ ...editDest, name: e.target.value })} />
                        <Input className="w-36" dir="ltr" value={editDest.slug} onChange={e => setEditDest({ ...editDest, slug: e.target.value.trim() })} />
                        <label className="flex items-center gap-1.5 text-xs font-bold"><input type="checkbox" checked={editDest.isDomestic} onChange={e => setEditDest({ ...editDest, isDomestic: e.target.checked })} />داخلی</label>
                        <ImageSlot label="کاور" value={editDest.image} onChange={v => setEditDest({ ...editDest, image: v })} />
                        <ImageSlot label="بنر" value={editDest.banner} onChange={v => setEditDest({ ...editDest, banner: v })} />
                        <Button size="sm" onClick={saveDest} disabled={busy} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark">ذخیره</Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditDest(null)}><X className="h-4 w-4" /></Button>
                      </div>
                    ) : (
                      <>
                        <button className="flex flex-1 items-center gap-2 text-right" onClick={() => toggle(country.id)}>
                          {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                          {country.image ? <img src={country.image} alt="" className="h-8 w-8 rounded-md object-cover" /> : <Globe className="h-4 w-4 text-primary" />}
                          <span className="text-sm font-bold text-foreground">{country.name}</span>
                          <span className="font-mono text-xs text-muted-foreground" dir="ltr">{country.slug}</span>
                          {country.isDomestic && <Badge variant="info">داخلی</Badge>}
                          <Badge variant="secondary">{faNum(cities.length)} شهر</Badge>
                          {country.banner && <Badge variant="outline">بنر</Badge>}
                        </button>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditDest({ id: country.id, name: country.name, slug: country.slug, isDomestic: country.isDomestic, image: country.image ?? null, banner: country.banner ?? null })}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleteTarget({ kind: "destination", id: country.id, name: country.name })}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </>
                    )}
                  </div>

                  {open && (
                    <div className="border-t border-border/60 p-3">
                      {cities.length > 0 && (
                        <div className="mb-3 divide-y divide-border/40">
                          {cities.map(city => (
                            <div key={city.id} className="flex items-center justify-between gap-3 py-2">
                              {editDest?.id === city.id ? (
                                <div className="flex flex-1 flex-wrap items-end gap-2">
                                  <Input className="w-36" value={editDest.name} onChange={e => setEditDest({ ...editDest, name: e.target.value })} />
                                  <Input className="w-36" dir="ltr" value={editDest.slug} onChange={e => setEditDest({ ...editDest, slug: e.target.value.trim() })} />
                                  <ImageSlot label="کاور" value={editDest.image} onChange={v => setEditDest({ ...editDest, image: v })} />
                                  <ImageSlot label="بنر" value={editDest.banner} onChange={v => setEditDest({ ...editDest, banner: v })} />
                                  <Button size="sm" onClick={saveDest} disabled={busy} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark">ذخیره</Button>
                                  <Button size="sm" variant="ghost" onClick={() => setEditDest(null)}><X className="h-4 w-4" /></Button>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center gap-2">
                                    {city.image ? <img src={city.image} alt="" className="h-7 w-7 rounded object-cover" /> : <MapPin className="h-3.5 w-3.5 text-muted-foreground" />}
                                    <span className="text-sm font-bold text-foreground">{city.name}</span>
                                    <span className="font-mono text-xs text-muted-foreground" dir="ltr">{city.slug}</span>
                                    <Badge variant="secondary">{faNum(city._count?.tours ?? 0)} تور</Badge>
                                    {city.banner && <Badge variant="outline">بنر</Badge>}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditDest({ id: city.id, name: city.name, slug: city.slug, isDomestic: city.isDomestic, image: city.image ?? null, banner: city.banner ?? null })}><Pencil className="h-3.5 w-3.5" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleteTarget({ kind: "destination", id: city.id, name: city.name })}><Trash2 className="h-3.5 w-3.5" /></Button>
                                  </div>
                                </>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="grid items-end gap-2 md:grid-cols-[1fr_1fr_auto_auto_auto]">
                        <Input placeholder={`نام شهر در ${country.name}...`} value={cf.name} onChange={e => setCityForms(s => ({ ...s, [country.id]: { ...cf, name: e.target.value } }))} />
                        <Input dir="ltr" placeholder="istanbul" value={cf.slug} onChange={e => setCityForms(s => ({ ...s, [country.id]: { ...cf, slug: e.target.value.trim() } }))} />
                        <ImageSlot label="کاور" value={cf.image} onChange={v => setCityForms(s => ({ ...s, [country.id]: { ...cf, image: v } }))} />
                        <ImageSlot label="بنر" value={cf.banner} onChange={v => setCityForms(s => ({ ...s, [country.id]: { ...cf, banner: v } }))} />
                        <Button size="sm" onClick={() => addCity(country.id)} disabled={busy} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark"><Plus className="ml-1.5 h-3.5 w-3.5" />افزودن شهر</Button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Panel>

      <AlertDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف {deleteTarget?.kind === "category" ? "دسته‌بندی" : "مقصد"}</AlertDialogTitle>
            <AlertDialogDescription>«{deleteTarget?.name}» حذف شود؟ {deleteTarget?.kind === "destination" && "اگر کشور باشد، شهرهای زیرمجموعه نیز حذف می‌شوند."}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={e => { e.preventDefault(); confirmDelete() }} disabled={busy} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{busy ? "در حال حذف..." : "حذف"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
