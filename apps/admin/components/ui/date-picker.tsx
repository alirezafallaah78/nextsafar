"use client"

import { useState, useRef, useEffect } from "react"
import { createPortal } from "react-dom"
import { Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { jalaliMonths } from "@/lib/jalali"

interface DatePickerProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

// تبدیل تاریخ میلادی به شمسی
function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
  let gy2 = gm > 2 ? gy + 1 : gy
  let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1]
  let jy = -1595 + 33 * Math.floor(days / 12053)
  days %= 12053
  jy += 4 * Math.floor(days / 1461)
  days %= 1461
  if (days > 365) {
    jy += Math.floor((days - 1) / 365)
    days = (days - 1) % 365
  }
  let jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30)
  let jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30)
  return [jy, jm, jd]
}

// تبدیل تاریخ شمسی به میلادی
function jalaliToGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  jy += 1595
  let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186)
  let gy = 400 * Math.floor(days / 146097)
  days %= 146097
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524)
    days %= 36524
    if (days >= 365) days++
  }
  gy += 4 * Math.floor(days / 1461)
  days %= 1461
  if (days > 365) {
    gy += Math.floor((days - 1) / 365)
    days = (days - 1) % 365
  }
  let gd = days + 1
  const sal_a = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  let gm = 0
  for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm]
  return [gy, gm, gd]
}

// تبدیل اعداد فارسی/عربی به انگلیسی
function toEnglishDigits(str: string): string {
  return str.replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString())
            .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString())
}

// تبدیل اعداد انگلیسی به فارسی
function toPersianDigits(str: string): string {
  return str.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[parseInt(d)])
}

// اعتبارسنجی تاریخ شمسی
function isValidJalaliDate(jy: number, jm: number, jd: number): boolean {
  if (jy < 1 || jy > 3000) return false
  if (jm < 1 || jm > 12) return false
  if (jd < 1) return false
  
  const daysInMonth = jm <= 6 ? 31 : jm <= 11 ? 30 : (jy % 4 === 3 ? 30 : 29)
  return jd <= daysInMonth
}

export function DatePicker({ value, onChange, placeholder = "۱۴۰۵/۰۱/۰۱", disabled, className }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const [inputValue, setInputValue] = useState(value)
  const [viewDate, setViewDate] = useState(() => {
    if (value) {
      const parts = toEnglishDigits(value).split("/")
      if (parts.length === 3) {
        const [y, m, d] = parts.map(Number)
        if (isValidJalaliDate(y, m, d)) {
          return { year: y, month: m, day: d }
        }
      }
    }
    const [jy, jm, jd] = gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate())
    return { year: jy, month: jm, day: jd }
  })
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const inputRef = useRef<HTMLInputElement>(null)
  const calendarRef = useRef<HTMLDivElement>(null)

  // محاسبه موقعیت تقویم
  useEffect(() => {
    if (open && inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect()
      setPosition({
        top: rect.bottom + window.scrollY + 4,
        left: rect.left + window.scrollX
      })
    }
  }, [open])

  // بستن تقویم با کلیک بیرون
  useEffect(() => {
    if (!open) return
    
    const handleClickOutside = (e: MouseEvent) => {
      if (
        inputRef.current &&
        !inputRef.current.contains(e.target as Node) &&
        calendarRef.current &&
        !calendarRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [open])

  useEffect(() => {
    setInputValue(value)
    if (value) {
      const parts = toEnglishDigits(value).split("/")
      if (parts.length === 3) {
        const [y, m, d] = parts.map(Number)
        if (isValidJalaliDate(y, m, d)) {
          setViewDate({ year: y, month: m, day: d })
        }
      }
    }
  }, [value])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setInputValue(val)
    const cleaned = toEnglishDigits(val).replace(/[^\d/]/g, "")
    const parts = cleaned.split("/")
    if (parts.length === 3 && parts.every((p) => p.length > 0)) {
      const [y, m, d] = parts.map(Number)
      if (isValidJalaliDate(y, m, d)) {
        const formatted = `${toPersianDigits(y.toString())}/${toPersianDigits(m.toString().padStart(2, "0"))}/${toPersianDigits(d.toString().padStart(2, "0"))}`
        onChange(formatted)
      }
    }
  }

  const prevMonth = () => {
    setViewDate((prev) => {
      if (prev.month === 1) return { year: prev.year - 1, month: 12, day: prev.day }
      return { ...prev, month: prev.month - 1 }
    })
  }

  const nextMonth = () => {
    setViewDate((prev) => {
      if (prev.month === 12) return { year: prev.year + 1, month: 1, day: prev.day }
      return { ...prev, month: prev.month + 1 }
    })
  }

  const selectDay = (day: number) => {
    const newView = { ...viewDate, day }
    setViewDate(newView)
    const formatted = `${toPersianDigits(newView.year.toString())}/${toPersianDigits(newView.month.toString().padStart(2, "0"))}/${toPersianDigits(day.toString().padStart(2, "0"))}`
    onChange(formatted)
    setInputValue(formatted)
    setOpen(false)
  }

  const goToToday = () => {
    const [jy, jm, jd] = gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate())
    const newView = { year: jy, month: jm, day: jd }
    setViewDate(newView)
    const formatted = `${toPersianDigits(jy.toString())}/${toPersianDigits(jm.toString().padStart(2, "0"))}/${toPersianDigits(jd.toString().padStart(2, "0"))}`
    onChange(formatted)
    setInputValue(formatted)
    setOpen(false)
  }

  // محاسبه روزهای ماه
  const daysInMonth = viewDate.month <= 6 ? 31 : viewDate.month <= 11 ? 30 : (viewDate.year % 4 === 3 ? 30 : 29)
  
  // محاسبه روز هفته اولین روز ماه
  const [gy, gm, gd] = jalaliToGregorian(viewDate.year, viewDate.month, 1)
  const firstDayOfWeek = new Date(gy, gm - 1, gd).getDay() // 0=Sunday
  
  // تبدیل به شنبه شروع (شنبه = 6 در JS، اما ما شنبه را 0 می‌خواهیم)
  const startOffset = (firstDayOfWeek + 1) % 7

  // روزهای ماه
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)

  // تاریخ امروز
  const [todayY, todayM, todayD] = gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate())

  // تاریخ انتخاب‌شده
  let selectedY = 0, selectedM = 0, selectedD = 0
  if (value) {
    const parts = toEnglishDigits(value).split("/")
    if (parts.length === 3) {
      selectedY = Number(parts[0])
      selectedM = Number(parts[1])
      selectedD = Number(parts[2])
    }
  }

  const weekDays = ["ش", "ی", "د", "س", "چ", "پ", "ج"]

  // تقویم Portal
  const calendar = open && createPortal(
    <div
      ref={calendarRef}
      className="fixed z-[9999] w-[280px] rounded-lg border border-border bg-card shadow-xl p-3"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <Button variant="ghost" size="sm" onClick={prevMonth} className="h-7 w-7 p-0">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Button>
        <div className="text-sm font-bold">
          {jalaliMonths[viewDate.month - 1]} {toPersianDigits(viewDate.year.toString())}
        </div>
        <Button variant="ghost" size="sm" onClick={nextMonth} className="h-7 w-7 p-0">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {weekDays.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startOffset }, (_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}
        {days.map((day) => {
          const isToday = viewDate.year === todayY && viewDate.month === todayM && day === todayD
          const isSelected = viewDate.year === selectedY && viewDate.month === selectedM && day === selectedD

          return (
            <button
              key={day}
              onClick={() => selectDay(day)}
              className={`
                aspect-square rounded-md text-sm font-medium transition-colors
                ${isSelected ? "bg-primary text-primary-foreground" : ""}
                ${!isSelected && isToday ? "bg-primary/10 text-primary" : ""}
                ${!isSelected && !isToday ? "hover:bg-accent" : ""}
              `}
            >
              {toPersianDigits(day.toString())}
            </button>
          )
        })}
      </div>

      <div className="mt-3 pt-3 border-t border-border flex gap-2">
        <Button variant="outline" size="sm" className="flex-1" onClick={goToToday}>
          امروز
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          بستن
        </Button>
      </div>
    </div>,
    document.body
  )

  return (
    <div className="relative">
      <div className="relative">
        <Input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onClick={() => !disabled && setOpen(!open)}
          onFocus={() => !disabled && setOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
          className={`${className} pr-10 cursor-pointer`}
          dir="ltr"
        />
        <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      </div>
      {calendar}
    </div>
  )
}
