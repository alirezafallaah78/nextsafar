"use client"

import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from "react"
import { createPortal } from "react-dom"
import * as faCal from "date-fns-jalali"
import * as enCal from "date-fns"
import { faIR } from "date-fns-jalali/locale"
import { Calendar, ChevronLeft, ChevronRight, Repeat } from "lucide-react"
import { cn } from "@/lib/utils"

export interface DateRangeValue { from?: string; to?: string } // ISO "YYYY-MM-DD"

interface Props {
  value: DateRangeValue
  onChange: (v: DateRangeValue) => void
  minDate?: string
  fromName?: string
  toName?: string
  placeholder?: string
  disabled?: boolean
}

const pad2 = (n: number) => String(n).padStart(2, "0")
const dateToIso = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
const isoToDate = (s?: string): Date | null => {
  if (!s) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return null
  const d = new Date(+m[1], +m[2] - 1, +m[3]); d.setHours(0, 0, 0, 0)
  return isNaN(d.getTime()) ? null : d
}
const faNum = (n: number) => n.toLocaleString("fa-IR")
const WD_FA = ["ش","ی","د","س","چ","پ","ج"]
const WD_EN = ["S","M","T","W","T","F","S"]

function monthCells(m: Date, cal: any, satStart: boolean): (Date | null)[] {
  const start = cal.startOfMonth(m)
  const count = cal.getDate(cal.endOfMonth(m))
  const offset = satStart ? (cal.getDay(start) + 1) % 7 : cal.getDay(start)
  const cells: (Date | null)[] = Array.from({ length: offset }, () => null)
  for (let d = 1; d <= count; d++) cells.push(cal.setDate(start, d))
  return cells
}

interface PanelProps {
  initial: { from: Date | null; to: Date | null }
  minDate: Date | null
  fromName: string
  toName: string
  onConfirm: (v: DateRangeValue) => void
}

function RangeCalendarPanel({ initial, minDate, fromName, toName, onConfirm }: PanelProps) {
  const [cal, setCal] = useState<"fa" | "en">("fa")
  const [pending, setPending] = useState(initial)
  const [hover, setHover] = useState<Date | null>(null)
  const lib = cal === "fa" ? faCal : enCal

  const today = useMemo(() => { const t = new Date(); t.setHours(0, 0, 0, 0); return t }, [])
  const effMin = minDate ?? today

  const [viewMonth, setViewMonth] = useState<Date>(() => faCal.startOfMonth(initial.from ?? effMin))

  const atMinMonth = viewMonth.getTime() <= lib.startOfMonth(effMin).getTime()
  const switchCal = (c: "fa" | "en") => { setCal(c); const nc = c === "fa" ? faCal : enCal; setViewMonth(nc.startOfMonth(viewMonth)) }
  const goToday = () => setViewMonth(lib.startOfMonth(today.getTime() < effMin.getTime() ? effMin : today))

  const pick = (day: Date) => {
    let next: { from: Date | null; to: Date | null }
    if (!pending.from || (pending.from && pending.to)) next = { from: day, to: null }
    else if (day.getTime() < pending.from.getTime()) next = { from: day, to: null }
    else next = { from: pending.from, to: day }
    setPending(next)
  }

  const preview = useMemo(() => {
    if (!pending.from || pending.to || !hover) return pending
    if (hover.getTime() < pending.from.getTime()) return { from: hover, to: pending.from }
    return { from: pending.from, to: hover }
  }, [pending, hover])

  const nights = pending.from && pending.to ? enCal.differenceInCalendarDays(pending.to, pending.from) : 0
  const canConfirm = !!pending.from && !!pending.to
  const fmt = (d: Date) => cal === "fa" ? faCal.format(d, "d MMMM", { locale: faIR }) : enCal.format(d, "d MMMM")
  const months = [viewMonth, lib.addMonths(viewMonth, 1)]

  return (
    <div dir="rtl">
      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={goToday} className="text-xs font-bold text-primary hover:opacity-80">برو به امروز</button>
        <button type="button" onClick={() => switchCal(cal === "fa" ? "en" : "fa")}
          className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-primary">
          <Repeat className="w-3.5 h-3.5" />{cal === "fa" ? "تقویم میلادی" : "تقویم شمسی"}
        </button>
      </div>

      <div className="relative">
        <button type="button" onClick={() => setViewMonth(lib.addMonths(viewMonth, -1))} aria-label="ماه قبل"
          className={cn("absolute top-1 right-0 w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-accent z-10", atMinMonth && "invisible")}>
          <ChevronRight className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => setViewMonth(lib.addMonths(viewMonth, 1))} aria-label="ماه بعد"
          className="absolute top-1 left-0 w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-accent z-10">
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-6">
          {months.map((m, mi) => (
            <div key={mi} className={mi === 1 ? "hidden md:block" : ""}>
              <div className="text-center font-bold text-sm text-foreground mb-2 h-7 flex items-center justify-center">
                {cal === "fa" ? faCal.format(m, "MMMM yyyy", { locale: faIR }) : enCal.format(m, "MMMM yyyy")}
              </div>
              <div className="grid grid-cols-7">
                {(cal === "fa" ? WD_FA : WD_EN).map((w, i) => (
                  <div key={i} className="h-6 flex items-center justify-center text-[10px] font-bold text-muted-foreground">{w}</div>
                ))}
                {monthCells(m, lib, cal === "fa").map((d, i) => {
                  if (!d) return <div key={`b${i}`} className="h-8" />
                  const t = d.getTime()
                  const isToday = t === today.getTime()
                  const isDisabled = isToday || t < effMin.getTime()
                  const isStart = !!preview.from && t === preview.from.getTime()
                  const isEnd = !!preview.to && t === preview.to.getTime()
                  const inRange = !!preview.from && !!preview.to && t > preview.from.getTime() && t < preview.to.getTime()
                  return (
                    <div key={i} className={cn("h-8 flex items-center justify-center", inRange && "bg-primary/10 rounded-md")}
                      onMouseEnter={() => setHover(d)} onMouseLeave={() => setHover(null)}>
                      <button type="button" disabled={isDisabled} onClick={() => pick(d)}
                        className={cn("w-8 h-8 flex items-center justify-center rounded-md text-xs transition-colors",
                          isDisabled ? "opacity-30 line-through text-muted-foreground cursor-not-allowed"
                          : isStart || isEnd ? "bg-primary text-primary-foreground font-bold shadow-sm"
                          : isToday ? "border-2 border-primary text-primary font-bold"
                          : "text-foreground hover:bg-primary hover:text-primary-foreground cursor-pointer")}>
                        {cal === "fa" ? faNum(lib.getDate(d)) : lib.getDate(d)}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-border">
        <div className="text-xs font-bold text-muted-foreground leading-6">
          {fromName} <span className="text-foreground">{pending.from ? fmt(pending.from) : "انتخاب کنید"}</span>
          {" — "}{toName} <span className="text-foreground">{pending.to ? fmt(pending.to) : "—"}</span>
          {nights > 0 && <span className="text-primary"> ({faNum(nights)} شب)</span>}
        </div>
        <button type="button" disabled={!canConfirm}
          onClick={() => pending.from && pending.to && onConfirm({ from: dateToIso(pending.from), to: dateToIso(pending.to) })}
          className="h-8 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed shrink-0">
          تایید
        </button>
      </div>
    </div>
  )
}

export function DateRangePicker({ value, onChange, minDate, fromName = "تاریخ رفت", toName = "تاریخ برگشت", placeholder = "انتخاب تاریخ رفت و برگشت", disabled }: Props) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0, width: 560 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const updatePosition = useCallback(() => {
    const el = triggerRef.current; if (!el) return
    const r = el.getBoundingClientRect()
    const width = Math.min(560, window.innerWidth - 16)
    const height = 380
    let top = r.bottom + 4
    if (top + height > window.innerHeight - 8) top = Math.max(8, r.top - height - 4)
    let left = r.left
    left = Math.min(Math.max(8, left), window.innerWidth - width - 8)
    setPos({ top, left, width })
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
      if (triggerRef.current?.contains(e.target as Node) || panelRef.current?.contains(e.target as Node)) return
      setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey) }
  }, [open])

  const fmtTrigger = (iso?: string) => iso ? faCal.format(isoToDate(iso)!, "d MMMM yyyy", { locale: faIR }) : "—"

  const panel = open && createPortal(
    <div ref={panelRef} className="fixed z-[9999] rounded-lg border border-border bg-card shadow-xl p-4"
      style={{ top: pos.top, left: pos.left, width: pos.width }}>
      <RangeCalendarPanel
        initial={{ from: isoToDate(value.from), to: isoToDate(value.to) }}
        minDate={isoToDate(minDate)}
        fromName={fromName} toName={toName}
        onConfirm={(v) => { onChange(v); setOpen(false) }}
      />
    </div>,
    document.body
  )

  return (
    <>
      <button ref={triggerRef} type="button" disabled={disabled} onClick={() => setOpen(o => !o)}
        className="flex h-10 w-full items-center gap-2 rounded-md border border-input bg-background px-3 text-sm text-right transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30 disabled:opacity-50">
        <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
        {value.from ? (
          <span className="flex-1 truncate text-foreground">
            <span className="text-muted-foreground">{fromName}: </span>{fmtTrigger(value.from)}
            <span className="mx-2 text-muted-foreground">|</span>
            <span className="text-muted-foreground">{toName}: </span>{value.to ? fmtTrigger(value.to) : "—"}
          </span>
        ) : (
          <span className="flex-1 text-muted-foreground">{placeholder}</span>
        )}
      </button>
      {panel}
    </>
  )
}
