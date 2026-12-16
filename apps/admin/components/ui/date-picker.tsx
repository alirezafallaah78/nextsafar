"use client"

import { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react"
import { createPortal } from "react-dom"
import { Calendar, Repeat } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { jalaliMonths } from "@/lib/jalali"

interface DatePickerProps {
  /** مقدار canonical همیشه ISO میلادی "YYYY-MM-DD" است ("" = خالی) */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  /** حداقل تاریخ مجاز (ISO) — روزهای قبل از آن غیرفعال می‌شوند */
  minDate?: string
  defaultCalendar?: "jalali" | "gregorian"
}

const gregorianMonths = ["ژانویه","فوریه","مارس","آوریل","مه","ژوئن","ژوئیه","اوت","سپتامبر","اکتبر","نوامبر","دسامبر"]
const weekDays = ["ش","ی","د","س","چ","پ","ج"]
const pad2 = (n: number) => String(n).padStart(2, "0")
const isoFromGreg = (y: number, m: number, d: number) => `${y}-${pad2(m)}-${pad2(d)}`

function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const g_d_m = [0,31,59,90,120,151,181,212,243,273,304,334]
  const gy2 = gm > 2 ? gy + 1 : gy
  let days = 355666 + 365*gy + Math.floor((gy2+3)/4) - Math.floor((gy2+99)/100) + Math.floor((gy2+399)/400) + gd + g_d_m[gm-1]
  let jy = -1595 + 33*Math.floor(days/12053); days %= 12053
  jy += 4*Math.floor(days/1461); days %= 1461
  if (days > 365) { jy += Math.floor((days-1)/365); days = (days-1)%365 }
  const jm = days < 186 ? 1 + Math.floor(days/31) : 7 + Math.floor((days-186)/30)
  const jd = 1 + (days < 186 ? days%31 : (days-186)%30)
  return [jy, jm, jd]
}
function jalaliToGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  jy += 1595
  let days = -355668 + 365*jy + Math.floor(jy/33)*8 + Math.floor(((jy%33)+3)/4) + jd + (jm<7 ? (jm-1)*31 : (jm-7)*30+186)
  let gy = 400*Math.floor(days/146097); days %= 146097
  if (days > 36524) { gy += 100*Math.floor(--days/36524); days %= 36524; if (days >= 365) days++ }
  gy += 4*Math.floor(days/1461); days %= 1461
  if (days > 365) { gy += Math.floor((days-1)/365); days = (days-1)%365 }
  let gd = days + 1
  const sal_a = [0,31,(gy%4===0 && gy%100!==0)||gy%400===0?29:28,31,30,31,30,31,31,30,31,30,31]
  let gm = 0
  for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm]
  return [gy, gm, gd]
}
const toEnglishDigits = (s: string) => s.replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString()).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString())
const toPersianDigits = (s: string) => s.replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[parseInt(d)])
const isValidJalali = (y: number, m: number, d: number) => y>=1 && y<=3000 && m>=1 && m<=12 && d>=1 && d <= (m<=6?31:m<=11?30:(y%4===3?30:29))

function parseIso(value: string): { y: number; m: number; d: number } | null {
  if (!value) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return null
  const y = +m[1], mo = +m[2], d = +m[3]
  const dt = new Date(y, mo-1, d)
  if (dt.getFullYear()!==y || dt.getMonth()!==mo-1 || dt.getDate()!==d) return null
  return { y, m: mo, d }
}
const todayIso = () => { const n = new Date(); return isoFromGreg(n.getFullYear(), n.getMonth()+1, n.getDate()) }

export function DatePicker({ value, onChange, placeholder = "انتخاب تاریخ", disabled, className, minDate, defaultCalendar = "jalali" }: DatePickerProps) {
  const [mode, setMode] = useState<"jalali"|"gregorian">(defaultCalendar)
  const [open, setOpen] = useState(false)
  const [inputValue, setInputValue] = useState("")
  const [view, setView] = useState<{ year: number; month: number }>({ year: 1405, month: 1 })
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 })
  const inputRef = useRef<HTMLInputElement>(null)
  const calendarRef = useRef<HTMLDivElement>(null)
  const CAL_W = 288, CAL_H = 340

  const displayFromIso = useCallback((iso: string, m: "jalali"|"gregorian") => {
    const p = parseIso(iso); if (!p) return ""
    if (m === "gregorian") return iso
    const [jy, jm, jd] = gregorianToJalali(p.y, p.m, p.d)
    return toPersianDigits(`${jy}/${pad2(jm)}/${pad2(jd)}`)
  }, [])

  const syncFromValue = useCallback((iso: string, m: "jalali"|"gregorian") => {
    setInputValue(displayFromIso(iso, m))
    const p = parseIso(iso)
    if (p) {
      if (m === "gregorian") setView({ year: p.y, month: p.m })
      else { const [jy, jm] = gregorianToJalali(p.y, p.m, p.d); setView({ year: jy, month: jm }) }
    } else {
      const t = parseIso(todayIso())!
      if (m === "gregorian") setView({ year: t.y, month: t.m })
      else { const [jy, jm] = gregorianToJalali(t.y, t.m, t.d); setView({ year: jy, month: jm }) }
    }
  }, [displayFromIso])

  useEffect(() => { syncFromValue(value, mode) }, [value, mode, syncFromValue])

  // موقعیت‌دهی صحیح برای fixed (بدون scrollY) + به‌روزرسانی هنگام scroll/resize
  const updatePosition = useCallback(() => {
    const el = inputRef.current; if (!el) return
    const r = el.getBoundingClientRect()
    let top = r.bottom + 4
    if (top + CAL_H > window.innerHeight - 8) top = Math.max(8, r.top - CAL_H - 4)
    let left = r.left
    left = Math.min(Math.max(8, left), window.innerWidth - CAL_W - 8)
    setPos({ top, left })
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    window.addEventListener("scroll", updatePosition, true)
    window.addEventListener("resize", updatePosition)
    return () => { window.removeEventListener("scroll", updatePosition, true); window.removeEventListener("resize", updatePosition) }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (inputRef.current?.contains(e.target as Node) || calendarRef.current?.contains(e.target as Node)) return
      setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [open])

  const isDisabledDay = (iso: string) => !!minDate && iso < minDate

  const selectIso = (iso: string) => {
    if (isDisabledDay(iso)) return
    onChange(iso)
    setInputValue(displayFromIso(iso, mode))
    setOpen(false)
  }

  const dayIso = (day: number) => {
    if (mode === "gregorian") return isoFromGreg(view.year, view.month, day)
    const [gy, gm, gd] = jalaliToGregorian(view.year, view.month, day)
    return isoFromGreg(gy, gm, gd)
  }

  const daysInMonth = mode === "gregorian"
    ? new Date(view.year, view.month, 0).getDate()
    : (view.month <= 6 ? 31 : view.month <= 11 ? 30 : (view.year % 4 === 3 ? 30 : 29))

  const startOffset = (() => {
    const dow = mode === "gregorian"
      ? new Date(view.year, view.month - 1, 1).getDay()
      : (() => { const [gy, gm, gd] = jalaliToGregorian(view.year, view.month, 1); return new Date(gy, gm-1, gd).getDay() })()
    return (dow + 1) % 7 // هفته از شنبه
  })()

  const prevMonth = () => setView(v => v.month === 1 ? { year: v.year-1, month: 12 } : { ...v, month: v.month-1 })
  const nextMonth = () => setView(v => v.month === 12 ? { year: v.year+1, month: 1 } : { ...v, month: v.month+1 })
  const toggleMode = () => setMode(m => m === "jalali" ? "gregorian" : "jalali")

  const tIso = todayIso()
  const selectedIso = parseIso(value) ? value : ""
  const title = mode === "jalali"
    ? `${jalaliMonths[view.month-1]} ${toPersianDigits(String(view.year))}`
    : `${gregorianMonths[view.month-1]} ${view.year}`

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    setInputValue(raw)
    const clean = toEnglishDigits(raw).trim()
    if (mode === "gregorian") {
      const p = parseIso(clean)
      if (p && !isDisabledDay(clean)) onChange(clean)
    } else {
      const parts = clean.split("/")
      if (parts.length === 3 && parts.every(x => x.length > 0)) {
        const [jy, jm, jd] = parts.map(Number)
        if (isValidJalali(jy, jm, jd)) {
          const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd)
          const iso = isoFromGreg(gy, gm, gd)
          if (!isDisabledDay(iso)) onChange(iso)
        }
      }
    }
  }

  const calendar = open && createPortal(
    <div ref={calendarRef} dir="rtl" className="fixed z-[9999] rounded-lg border border-border bg-card shadow-xl p-3"
      style={{ top: pos.top, left: pos.left, width: CAL_W }}>
      <div className="flex items-center justify-between mb-2 gap-1">
        <button type="button" onClick={prevMonth} className="h-7 w-7 rounded-md hover:bg-accent flex items-center justify-center" aria-label="ماه قبل">‹</button>
        <div className="text-sm font-bold text-foreground flex-1 text-center">{title}</div>
        <button type="button" onClick={nextMonth} className="h-7 w-7 rounded-md hover:bg-accent flex items-center justify-center" aria-label="ماه بعد">›</button>
        <button type="button" onClick={toggleMode} title="تغییر تقویم"
          className="h-7 px-2 rounded-md border border-primary/30 bg-primary/5 text-[11px] font-bold text-primary hover:bg-primary/10 flex items-center gap-1">
          <Repeat className="h-3 w-3" />{mode === "jalali" ? "میلادی" : "شمسی"}
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-1">
        {weekDays.map(d => <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startOffset }, (_, i) => <div key={`e${i}`} className="aspect-square" />)}
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
          const iso = dayIso(day)
          const dis = isDisabledDay(iso)
          const isSel = iso === selectedIso
          const isToday = iso === tIso
          return (
            <button key={day} type="button" disabled={dis} onClick={() => selectIso(iso)}
              className={cn("aspect-square rounded-md text-sm font-medium transition-colors",
                isSel ? "bg-primary text-primary-foreground" : !dis && isToday ? "bg-primary/10 text-primary" : "",
                dis ? "text-muted-foreground/30 cursor-not-allowed" : !isSel ? "hover:bg-accent text-foreground" : "")}>
              {mode === "jalali" ? toPersianDigits(String(day)) : day}
            </button>
          )
        })}
      </div>
      <div className="mt-3 pt-3 border-t border-border flex gap-2">
        <button type="button" disabled={isDisabledDay(tIso)} onClick={() => selectIso(tIso)}
          className="flex-1 h-8 rounded-md border border-border text-xs font-bold hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed">امروز</button>
        <button type="button" onClick={() => setOpen(false)} className="h-8 px-3 rounded-md text-xs text-muted-foreground hover:bg-accent">بستن</button>
      </div>
    </div>,
    document.body
  )

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        type="text"
        value={inputValue}
        onChange={handleInput}
        onClick={() => !disabled && setOpen(o => !o)}
        onFocus={() => !disabled && setOpen(true)}
        placeholder={placeholder}
        disabled={disabled}
        dir="ltr"
        className={cn(className, "pl-10 cursor-pointer")}
      />
      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      {calendar}
    </div>
  )
}
