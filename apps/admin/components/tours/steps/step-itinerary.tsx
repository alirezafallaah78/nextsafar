"use client"

import { ArrowDown, ArrowUp, Plus, Route, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Panel } from "@/components/dashboard/panel"
import { faNum } from "@/lib/jalali"
import { uid, type TourFormV2 } from "@/lib/tour-data"

interface Props { data: TourFormV2; onChange: (f: TourFormV2) => void }

export function StepItinerary({ data, onChange }): Props) {
  if (!data) return null
  const list = data.itineraries
  const set = (l: typeof list) => onChange({ ...data, itineraries: l.map((x, i) => ({ ...x, dayNumber: i + 1 })) })
  const add = () => set([...list, { key: uid(), dayNumber: list.length + 1, title: "", description: "" }])
  const patch = (key: string, p: Partial<(typeof list)[0]>) => set(list.map((x) => (x.key === key ? { ...x, ...p } : x)))
  const remove = (key: string) => set(list.filter((x) => x.key !== key))
  const move = (i: number, dir: -1 | 1) => { const j = i + dir; if (j < 0 || j >= list.length) return; const l = [...list]; [l[i], l[j]] = [l[j], l[i]]; set(l) }

  return (
    <Panel title="برنامه سفر" description="برنامه روزانه تور"
      action={<Button onClick={add} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark"><Plus className="ml-2 h-4 w-4" />افزودن روز</Button>}>
      {list.length === 0 ? (
        <div className="py-12 text-center"><Route className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" /><p className="text-sm text-muted-foreground">هنوز روزی اضافه نشده.</p></div>
      ) : (
        <div className="space-y-3">
          {list.map((x, i) => (
            <div key={x.key} className="rounded-lg border border-border bg-card p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">روز {faNum(i + 1)}</span>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === list.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => remove(x.key)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
              <div className="grid gap-3">
                <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">عنوان روز</Label>
                  <Input value={x.title} onChange={(e) => patch(x.key, { title: e.target.value })} placeholder="مثلاً: ورود به استانبول و گشت شهری" /></div>
                <div className="space-y-1.5"><Label className="text-xs font-bold text-muted-foreground">توضیحات</Label>
                  <textarea rows={3} value={x.description} onChange={(e) => patch(x.key, { description: e.target.value })}
                    className="w-full rounded-md border border-input bg-background p-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30" /></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  )
}