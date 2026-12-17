/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useState } from "react"
import { Check, Plane, Hotel, UtensilsCrossed, Shield, FileText, Map, Gift, Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Panel } from "@/components/dashboard/panel"
import { cn } from "@/lib/utils"
import type { FormService, TourFormV2 } from "@/lib/tour-form"

const AIRLINES = [
  "ماهان","ایران‌ایر (هما)","آسمان","تابان","کیش‌ایر","قشم‌ایر","زاگرس","پویا","معراج","ساها",
  "ترکیش (Turkish)","قطر (Qatar)","امارات (Emirates)","فلای‌دوبی (flydubai)","ایرعربیا (Air Arabia)",
  "لوفت‌هانزا (Lufthansa)","آئروفلوت (Aeroflot)","چین جنوبی (China Southern)","مالزی (Malaysia)","تایلند (Thai)","سایر",
]

const TOUR_SERVICES_CATALOG = {
  transport: { label: "حمل‌ونقل", icon: Plane, services: [
    { id: "flight_outbound", name: "پرواز رفت", description: "بلیط هواپیما برای مسیر رفت", flight: true },
    { id: "flight_return", name: "پرواز برگشت", description: "بلیط هواپیما برای مسیر برگشت", flight: true },
    { id: "flight_roundtrip", name: "پرواز رفت و برگشت", description: "بلیط هواپیما رفت و برگشت", flight: true },
    { id: "transfer_airport_outbound", name: "ترانسفر فرودگاهی (رفت)", description: "انتقال از فرودگاه به هتل" },
    { id: "transfer_airport_return", name: "ترانسفر فرودگاهی (برگشت)", description: "انتقال از هتل به فرودگاه" },
    { id: "transfer_airport_roundtrip", name: "ترانسفر فرودگاهی (رفت و برگشت)", description: "انتقال دوطرفه فرودگاه" },
    { id: "train_ticket", name: "بلیط قطار", description: "بلیط قطار برای مسیر تور" },
    { id: "bus_ticket", name: "بلیط اتوبوس", description: "بلیط اتوبوس برای مسیر تور" },
    { id: "cruise", name: "کشتی کروز", description: "سفر با کشتی کروز" },
    { id: "boat_tour", name: "قایق تفریحی", description: "گشت با قایق" },
  ]},
  accommodation: { label: "اقامت", icon: Hotel, services: [
    { id: "hotel_full_board", name: "هتل (تمام وعده‌ها)", description: "اقامت با صبحانه، ناهار و شام" },
    { id: "hotel_breakfast", name: "هتل (صبحانه)", description: "اقامت با صبحانه" },
    { id: "hotel_half_board", name: "هتل (نیم‌برد)", description: "اقامت با صبحانه و یک وعده دیگر" },
    { id: "hotel_all_inclusive", name: "هتل (All Inclusive)", description: "اقامت با تمام وعده‌ها و نوشیدنی" },
    { id: "suite", name: "سوئیت", description: "اقامت در سوئیت" },
    { id: "villa", name: "ویلا", description: "اقامت در ویلا" },
    { id: "ecolodge", name: "اقامتگاه بوم‌گردی", description: "اقامت در اقامتگاه سنتی" },
    { id: "camping", name: "کمپینگ", description: "اقامت در چادر یا کمپ" },
  ]},
  food: { label: "غذا و نوشیدنی", icon: UtensilsCrossed, services: [
    { id: "breakfast", name: "صبحانه", description: "وعده صبحانه" },
    { id: "lunch", name: "ناهار", description: "وعده ناهار" },
    { id: "dinner", name: "شام", description: "وعده شام" },
    { id: "all_meals", name: "تمام وعده‌ها", description: "صبحانه، ناهار و شام" },
    { id: "snacks", name: "میان‌وعده", description: "میان‌وعده و نوشیدنی" },
    { id: "welcome_drink", name: "نوشیدنی خوش‌آمدگویی", description: "نوشیدنی هنگام ورود" },
  ]},
  insurance: { label: "بیمه و امنیت", icon: Shield, services: [
    { id: "travel_insurance", name: "بیمه مسافرتی", description: "بیمه حوادث و بیماری در سفر" },
    { id: "cancellation_insurance", name: "بیمه لغو تور", description: "بیمه در صورت لغو تور" },
    { id: "medical_insurance", name: "بیمه پزشکی", description: "پوشش هزینه‌های پزشکی" },
    { id: "persian_guide", name: "راهنمای فارسی‌زبان", description: "راهنمای تور به زبان فارسی" },
    { id: "local_guide", name: "راهنمای محلی", description: "راهنمای بومی منطقه" },
  ]},
  visa: { label: "ویزا و مدارک", icon: FileText, services: [
    { id: "visa_processing", name: "اخذ ویزا", description: "انجام کامل مراحل ویزا" },
    { id: "visa_consultation", name: "مشاوره ویزا", description: "راهنمایی برای اخذ ویزا" },
    { id: "visa_form", name: "تکمیل فرم ویزا", description: "پر کردن فرم درخواست ویزا" },
    { id: "document_translation", name: "ترجمه مدارک", description: "ترجمه رسمی مدارک" },
  ]},
  tours: { label: "گشت و تفریح", icon: Map, services: [
    { id: "city_tour", name: "گشت شهری", description: "بازدید از جاذبه‌های شهر" },
    { id: "nature_tour", name: "گشت طبیعت‌گردی", description: "بازدید از جاذبه‌های طبیعی" },
    { id: "attractions_visit", name: "بازدید از جاذبه‌ها", description: "ورودی جاذبه‌های توریستی" },
    { id: "walking_tour", name: "تور پیاده‌روی", description: "گشت پیاده در منطقه" },
    { id: "cycling_tour", name: "تور دوچرخه‌سواری", description: "گشت با دوچرخه" },
    { id: "food_tour", name: "تور غذا", description: "بازدید از رستوران‌ها و غذاخوری‌ها" },
    { id: "photography_tour", name: "تور عکاسی", description: "گشت مخصوص عکاسی" },
  ]},
  special: { label: "خدمات ویژه", icon: Gift, services: [
    { id: "airport_welcome", name: "استقبال فرودگاهی", description: "استقبال با تابلو در فرودگاه" },
    { id: "airport_farewell", name: "بدرقه فرودگاهی", description: "همراهی تا فرودگاه" },
    { id: "guide_24h", name: "راهنمای ۲۴ ساعته", description: "پشتیبانی ۲۴ ساعته" },
    { id: "local_sim", name: "سیم‌کارت محلی", description: "سیم‌کارت برای ارتباط" },
    { id: "currency_exchange", name: "تبدیل ارز", description: "کمک در تبدیل ارز" },
    { id: "extra_luggage", name: "چمدان اضافه", description: "امکان حمل چمدان اضافی" },
    { id: "child_seat", name: "صندلی کودک", description: "صندلی مخصوص کودک در خودرو" },
    { id: "wheelchair", name: "ویلچر", description: "ویلچر برای افراد کم‌توان" },
  ]},
} as const

interface StepServicesProps { data: TourFormV2; onChange: (data: TourFormV2) => void }

export function StepServices({ data, onChange }: StepServicesProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [expanded, setExpanded] = useState<Set<string>>(new Set(Object.keys(TOUR_SERVICES_CATALOG)))
  const services = data.services || []

  /* ═══ تطبیق بر اساس نام (چون id کاتالوگ در دیتابیس ذخیره نمی‌شود) ═══ */
  const findServiceNameById = (id: string): string => {
    for (const cat of Object.values(TOUR_SERVICES_CATALOG)) {
      const found = cat.services.find((s) => s.id === id);
      if (found) return found.name;
    }
    return "";
  }

  const isSelected = (id: string) => {
    const name = findServiceNameById(id);
    return services.some((s) => s.name === name);
  }
  const getAirline = (id: string) => {
    const name = findServiceNameById(id);
    return services.find((s) => s.name === name)?.airline ?? "";
  }

  const toggleService = (service: { id: string; name: string; description: string; flight?: boolean }) => {
    if (isSelected(service.id)) {
      onChange({ ...data, services: services.filter((s) => s.name !== service.name) })
    } else {
      const ns: FormService = { key: service.id, id: service.id, name: service.name, description: service.description, isIncluded: true, airline: service.flight ? "" : undefined }
      onChange({ ...data, services: [...services, ns] })
    }
  }
  const setAirline = (id: string, airline: string) => {
    const name = findServiceNameById(id);
    onChange({ ...data, services: services.map((s) => (s.name === name ? { ...s, airline } : s)) })
  }
  const toggleCategory = (key: string) => {
    const next = new Set(expanded)
    next.has(key) ? next.delete(key) : next.add(key)
    setExpanded(next)
  }
  const matches = (s: { name: string; description: string }) => {
    const q = searchQuery.trim().toLowerCase()
    return !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
  }

  const totalCount = Object.values(TOUR_SERVICES_CATALOG).reduce((sum, c) => sum + c.services.length, 0)

  return (
    <Panel title="خدمات تور" description="خدمات ارائه‌شده در این تور را انتخاب کنید — برای پرواز، ایرلاین را مشخص کنید"
      action={<Badge variant="secondary">{services.length} از {totalCount} انتخاب شده</Badge>}>
      <div className="mb-5 relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="جستجوی خدمات..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pr-10" />
      </div>

      <div className="space-y-4">
        {Object.entries(TOUR_SERVICES_CATALOG).map(([key, cat]) => {
          const Icon = cat.icon
          const items = cat.services.filter(matches)
          if (items.length === 0) return null
          const open = expanded.has(key)
          const selCount = cat.services.filter(s => isSelected(s.id)).length
          return (
            <div key={key} className="border border-border rounded-lg overflow-hidden">
              <button type="button" onClick={() => toggleCategory(key)}
                className="w-full flex items-center justify-between p-3 bg-muted/30 hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-primary" />
                  <span className="font-bold text-sm">{cat.label}</span>
                  {selCount > 0 && <Badge variant="secondary" className="text-xs">{selCount}</Badge>}
                </div>
                <span className="text-muted-foreground text-sm">{open ? "−" : "+"}</span>
              </button>

              {open && (
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                  {items.map((service) => {
                    const selected = isSelected(service.id)
                    const isFlight = "flight" in service && (service as any).flight
                    return (
                      <div key={service.id}
                        className={cn("rounded-lg border-2 p-2.5 transition-all",
                          selected ? "border-primary bg-primary/5" : "border-border hover:border-primary/40")}>
                        <label className="flex items-start gap-2 cursor-pointer">
                          <span className={cn("mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border-2",
                            selected ? "bg-primary border-primary" : "border-muted-foreground")}>
                            {selected && <Check className="h-2.5 w-2.5 text-primary-foreground" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-bold text-foreground leading-5">{service.name}</span>
                            <span className="block text-[10px] text-muted-foreground truncate" title={service.description}>{service.description}</span>
                          </span>
                          <input type="checkbox" className="sr-only" checked={selected} onChange={() => toggleService(service)} />
                        </label>
                        {isFlight && selected && (
                          <div className="mt-2">
                            <Select value={getAirline(service.id)} onChange={(e) => setAirline(service.id, e.target.value)} className="h-8 text-xs">
                              <option value="">انتخاب ایرلاین...</option>
                              {AIRLINES.map(a => <option key={a} value={a}>{a}</option>)}
                            </Select>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {services.length > 0 && (
        <div className="mt-5 p-3 bg-primary/5 rounded-lg border border-primary/20">
          <div className="font-bold text-sm mb-2">خدمات انتخاب شده ({services.length})</div>
          <div className="flex flex-wrap gap-1.5">
            {services.map(s => (
              <Badge key={s.id ?? s.key} variant="default" className="text-xs">
                {s.name}{s.airline ? ` — ${s.airline}` : ""}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </Panel>
  )
}
