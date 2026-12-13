"use client"

import { ConciergeBell, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { uid, type TourFormV2 } from "@/lib/tour-form"

interface Props { data: TourFormV2; onChange: (f: TourFormV2) => void }

export function StepServices({ data, onChange }: Props) {
  const list = data.services
  const set = (l: typeof list) => onChange({ ...data, services: l })
  const add = () => set([...list, { key: uid(), name: "", description: "", isIncluded: true }])
  const patch = (key: string, p: Partial<(typeof list)[0]>) => set(list.map((x) => (x.key === key ? { ...x, ...p } : x)))
  const remove = (key: string) => set(list.filter((x) => x.key !== key))

  return (
    <Panel title="خدمات تور" description="خدمات شامل / غیرشامل"
      action={<Button onClick={add} className="rounded-sm bg-primary text-primary-foreground hover:bg-primary-dark"><Plus className="ml-2 h-4 w-4" />افزودن خدمت</Button>}>
      {list.length === 0 ? (
        <div className="py-12 text-center"><ConciergeBell className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" /><p className="text-sm text-muted-foreground">هنوز خدمتی اضافه نشده.</p></div>
      ) : (
        <div className="space-y-3">
          {list.map((x) => (
            <div key={x.key} className="grid items-end gap-3 rounded-lg border border-border bg-card p-3 md:grid-cols-[1fr_1fr_160px_auto]">
              <Input value={x.name} onChange={(e) => patch(x.key, { name: e.target.value })} placeholder="نام خدمت (مثلاً بلیط هواپیما)" />
              <Input value={x.description} onChange={(e) => patch(x.key, { description: e.target.value })} placeholder="توضیح (اختیاری)" />
              <Select value={x.isIncluded ? "yes" : "no"} onChange={(e) => patch(x.key, { isIncluded: e.target.value === "yes" })}>
                <option value="yes">شامل می‌شود</option><option value="no">شامل نمی‌شود</option>
              </Select>
              <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive hover:bg-destructive/10" onClick={() => remove(x.key)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}
    </Panel>
  )
}