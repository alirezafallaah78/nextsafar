"use client"

import { Backpack, BedDouble, Plane } from "lucide-react"
import { Panel } from "@/components/dashboard/panel"
import type { LeadRecord } from "@/lib/admin-leads"
import { faNum } from "@/lib/jalali"

const FA_LABELS: Record<string, string> = {
  origin: "مبدأ", originCode: "کد مبدأ", destination: "مقصد", destCode: "کد مقصد",
  departDate: "تاریخ رفت", returnDate: "تاریخ برگشت", tripType: "نوع سفر", cabin: "کابین",
  adults: "بزرگسال", children: "کودک",
  hotelName: "هتل", hotelSlug: "اسلاگ هتل", city: "شهر", checkIn: "تاریخ ورود", checkOut: "تاریخ خروج", rooms: "اتاق",
  legacySource: "منبع قدیمی",
}
const CABIN_FA: Record<string, string> = { economy: "اکونومی", business: "تجاری", first: "فرست کلاس" }
const DATE_KEYS = new Set(["departDate", "returnDate", "checkIn", "checkOut"])

function fmt(key: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "—"
  if (DATE_KEYS.has(key)) {
    const d = new Date(String(v))
    return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("fa-IR")
  }
  if (key === "cabin") return CABIN_FA[String(v)] ?? String(v)
  if (key === "tripType") return v === "round" ? "رفت و برگشت" : "یک‌طرفه"
  if (typeof v === "number") return faNum(v)
  return String(v)
}

export default function LeadPayloadPanel({ lead }: { lead: LeadRecord }) {
  const p = lead.payload || {}
  const entries = Object.entries(p).filter(
    ([, v]) => v !== null && v !== undefined && v !== "" && typeof v !== "object",
  )
  if (entries.length === 0 && !lead.preferredDate && !lead.passengerCount) return null

  const isFlight = lead.type === "flight_query"
  const isHotel = lead.type === "hotel_query"
  const Icon = isFlight ? Plane : isHotel ? BedDouble : Backpack
  const title = isFlight ? "جزئیات استعلام پرواز" : isHotel ? "جزئیات استعلام هتل" : "جزئیات درخواست"

  const headline =
    isFlight && (p.origin || p.destination)
      ? `${p.origin ?? "—"}${p.originCode ? ` (${p.originCode})` : ""} ← ${p.destination ?? "—"}${p.destCode ? ` (${p.destCode})` : ""}`
      : isHotel && p.hotelName
        ? String(p.hotelName)
        : null

  const skip = headline ? new Set(["origin", "originCode", "destination", "destCode", "hotelName"]) : new Set<string>()

  return (
    <Panel title={title} description="اطلاعات ساختاریافتهٔ فرم مشتری">
      {headline && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-primary/20 bg-primary/5 p-3">
          <Icon className="h-5 w-5 shrink-0 text-primary" />
          <span className="text-sm font-bold text-foreground">{headline}</span>
        </div>
      )}
      <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {entries.filter(([k]) => !skip.has(k)).map(([k, v]) => (
          <div key={k} className="rounded-md border border-border p-3">
            <p className="text-[11px] text-muted-foreground">{FA_LABELS[k] ?? k}</p>
            <p className="mt-1 font-bold text-foreground">{fmt(k, v)}</p>
          </div>
        ))}
        {lead.preferredDate && (
          <div className="rounded-md border border-border p-3">
            <p className="text-[11px] text-muted-foreground">تاریخ ترجیحی</p>
            <p className="mt-1 font-bold text-foreground">{lead.preferredDate}</p>
          </div>
        )}
        {lead.passengerCount ? (
          <div className="rounded-md border border-border p-3">
            <p className="text-[11px] text-muted-foreground">تعداد مسافر</p>
            <p className="mt-1 font-bold text-foreground">{faNum(lead.passengerCount)}</p>
          </div>
        ) : null}
      </div>
    </Panel>
  )
}
