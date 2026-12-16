/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useState } from "react"
import { Check, Plane, Hotel, UtensilsCrossed, Shield, FileText, Map, Gift, Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/dashboard/panel"
import type { FormService, TourFormV2 } from "@/lib/tour-form"

// لیست کامل خدمات استاندارد تور
const TOUR_SERVICES_CATALOG = {
  transport: {
    label: "حمل‌ونقل",
    icon: Plane,
    services: [
      { id: "flight_outbound", name: "پرواز رفت", description: "بلیط هواپیما برای مسیر رفت" },
      { id: "flight_return", name: "پرواز برگشت", description: "بلیط هواپیما برای مسیر برگشت" },
      { id: "flight_roundtrip", name: "پرواز رفت و برگشت", description: "بلیط هواپیما رفت و برگشت" },
      { id: "transfer_airport_outbound", name: "ترانسفر فرودگاهی (رفت)", description: "انتقال از فرودگاه به هتل" },
      { id: "transfer_airport_return", name: "ترانسفر فرودگاهی (برگشت)", description: "انتقال از هتل به فرودگاه" },
      { id: "transfer_airport_roundtrip", name: "ترانسفر فرودگاهی (رفت و برگشت)", description: "انتقال دوطرفه فرودگاه" },
      { id: "train_ticket", name: "بلیط قطار", description: "بلیط قطار برای مسیر تور" },
      { id: "bus_ticket", name: "بلیط اتوبوس", description: "بلیط اتوبوس برای مسیر تور" },
      { id: "cruise", name: "کشتی کروز", description: "سفر با کشتی کروز" },
      { id: "boat_tour", name: "قایق تفریحی", description: "گشت با قایق" },
    ]
  },
  accommodation: {
    label: "اقامت",
    icon: Hotel,
    services: [
      { id: "hotel_full_board", name: "هتل (تمام وعده‌ها)", description: "اقامت با صبحانه، ناهار و شام" },
      { id: "hotel_breakfast", name: "هتل (صبحانه)", description: "اقامت با صبحانه" },
      { id: "hotel_half_board", name: "هتل (نیم‌برد)", description: "اقامت با صبحانه و یک وعده دیگر" },
      { id: "hotel_all_inclusive", name: "هتل (All Inclusive)", description: "اقامت با تمام وعده‌ها و نوشیدنی" },
      { id: "suite", name: "سوئیت", description: "اقامت در سوئیت" },
      { id: "villa", name: "ویلا", description: "اقامت در ویلا" },
      { id: "ecolodge", name: "اقامتگاه بوم‌گردی", description: "اقامت در اقامتگاه سنتی" },
      { id: "camping", name: "کمپینگ", description: "اقامت در چادر یا کمپ" },
    ]
  },
  food: {
    label: "غذا و نوشیدنی",
    icon: UtensilsCrossed,
    services: [
      { id: "breakfast", name: "صبحانه", description: "وعده صبحانه" },
      { id: "lunch", name: "ناهار", description: "وعده ناهار" },
      { id: "dinner", name: "شام", description: "وعده شام" },
      { id: "all_meals", name: "تمام وعده‌ها", description: "صبحانه، ناهار و شام" },
      { id: "snacks", name: "میان‌وعده", description: "میان‌وعده و نوشیدنی" },
      { id: "welcome_drink", name: "نوشیدنی خوش‌آمدگویی", description: "نوشیدنی هنگام ورود" },
    ]
  },
  insurance: {
    label: "بیمه و امنیت",
    icon: Shield,
    services: [
      { id: "travel_insurance", name: "بیمه مسافرتی", description: "بیمه حوادث و بیماری در سفر" },
      { id: "cancellation_insurance", name: "بیمه لغو تور", description: "بیمه در صورت لغو تور" },
      { id: "medical_insurance", name: "بیمه پزشکی", description: "پوشش هزینه‌های پزشکی" },
      { id: "persian_guide", name: "راهنمای فارسی‌زبان", description: "راهنمای تور به زبان فارسی" },
      { id: "local_guide", name: "راهنمای محلی", description: "راهنمای بومی منطقه" },
    ]
  },
  visa: {
    label: "ویزا و مدارک",
    icon: FileText,
    services: [
      { id: "visa_processing", name: "اخذ ویزا", description: "انجام کامل مراحل ویزا" },
      { id: "visa_consultation", name: "مشاوره ویزا", description: "راهنمایی برای اخذ ویزا" },
      { id: "visa_form", name: "تکمیل فرم ویزا", description: "پر کردن فرم درخواست ویزا" },
      { id: "document_translation", name: "ترجمه مدارک", description: "ترجمه رسمی مدارک" },
    ]
  },
  tours: {
    label: "گشت و تفریح",
    icon: Map,
    services: [
      { id: "city_tour", name: "گشت شهری", description: "بازدید از جاذبه‌های شهر" },
      { id: "nature_tour", name: "گشت طبیعت‌گردی", description: "بازدید از جاذبه‌های طبیعی" },
      { id: "attractions_visit", name: "بازدید از جاذبه‌ها", description: "ورودی جاذبه‌های توریستی" },
      { id: "walking_tour", name: "تور پیاده‌روی", description: "گشت پیاده در منطقه" },
      { id: "cycling_tour", name: "تور دوچرخه‌سواری", description: "گشت با دوچرخه" },
      { id: "food_tour", name: "تور غذا", description: "بازدید از رستوران‌ها و غذاخوری‌ها" },
      { id: "photography_tour", name: "تور عکاسی", description: "گشت مخصوص عکاسی" },
    ]
  },
  special: {
    label: "خدمات ویژه",
    icon: Gift,
    services: [
      { id: "airport_welcome", name: "استقبال فرودگاهی", description: "استقبال با تابلو در فرودگاه" },
      { id: "airport_farewell", name: "بدرقه فرودگاهی", description: "همراهی تا فرودگاه" },
      { id: "guide_24h", name: "راهنمای ۲۴ ساعته", description: "پشتیبانی ۲۴ ساعته" },
      { id: "local_sim", name: "سیم‌کارت محلی", description: "سیم‌کارت برای ارتباط" },
      { id: "currency_exchange", name: "تبدیل ارز", description: "کمک در تبدیل ارز" },
      { id: "extra_luggage", name: "چمدان اضافه", description: "امکان حمل چمدان اضافی" },
      { id: "child_seat", name: "صندلی کودک", description: "صندلی مخصوص کودک در خودرو" },
      { id: "wheelchair", name: "ویلچر", description: "ویلچر برای افراد کم‌توان" },
    ]
  }
}

interface StepServicesProps {
  data: TourFormV2
  onChange: (data: TourFormV2) => void
}

export function StepServices({ data, onChange }: StepServicesProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(Object.keys(TOUR_SERVICES_CATALOG))
  )

  const services = data.services || []

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(category)) {
      newExpanded.delete(category)
    } else {
      newExpanded.add(category)
    }
    setExpandedCategories(newExpanded)
  }

  const toggleService = (serviceId: string, serviceName: string) => {
    const existing = services.find(s => s.id === serviceId)
    if (existing) {
      // حذف سرویس
      const newServices = services.filter(s => s.id !== serviceId)
      onChange({ ...data, services: newServices })
    } else {
      // افزودن سرویس
      const newService: FormService = {
        key: serviceId,
        id: serviceId,
        name: serviceName,
        description: "",
        isIncluded: true
      }
      onChange({ ...data, services: [...services, newService] })
    }
  }

  const isServiceSelected = (serviceId: string) => {
    return services.some(s => s.id === serviceId)
  }

  const filterServices = (services: any[]) => {
    if (!searchQuery.trim()) return services
    const query = searchQuery.toLowerCase()
    return services.filter(
      s => s.name.toLowerCase().includes(query) || s.description.toLowerCase().includes(query)
    )
  }

  const selectedCount = services.length
  const totalCount = Object.values(TOUR_SERVICES_CATALOG).reduce(
    (sum, cat) => sum + cat.services.length,
    0
  )

  return (
    <Panel
      title="خدمات تور"
      description="خدماتی که در این تور ارائه می‌شود را انتخاب کنید"
      action={
        <div className="flex items-center gap-2">
          <Badge variant="secondary">
            {selectedCount} از {totalCount} انتخاب شده
          </Badge>
        </div>
      }
    >
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="جستجوی خدمات..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10"
          />
        </div>
      </div>

      <div className="space-y-6">
        {Object.entries(TOUR_SERVICES_CATALOG).map(([categoryKey, category]) => {
          const Icon = category.icon
          const filteredServices = filterServices(category.services)
          const isExpanded = expandedCategories.has(categoryKey)
          const selectedInCategory = category.services.filter(s => isServiceSelected(s.id)).length

          if (filteredServices.length === 0) return null

          return (
            <div key={categoryKey} className="border border-border rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => toggleCategory(categoryKey)}
                className="w-full flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="font-bold">{category.label}</span>
                  {selectedInCategory > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {selectedInCategory} انتخاب شده
                    </Badge>
                  )}
                </div>
                <span className="text-muted-foreground">{isExpanded ? "−" : "+"}</span>
              </button>

              {isExpanded && (
                <div className="p-4 space-y-2">
                  {filteredServices.map((service) => {
                    const isSelected = isServiceSelected(service.id)
                    return (
                      <label
                        key={service.id}
                        className={`
                          flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all
                          ${isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                          }
                        `}
                      >
                        <div className="flex-shrink-0 mt-0.5">
                          <div
                            className={`
                              w-5 h-5 rounded border-2 flex items-center justify-center
                              ${isSelected
                                ? "bg-primary border-primary"
                                : "border-muted-foreground"
                              }
                            `}
                          >
                            {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm">{service.name}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {service.description}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleService(service.id, service.name)}
                          className="sr-only"
                        />
                      </label>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {selectedCount > 0 && (
        <div className="mt-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
          <div className="font-bold mb-3">خدمات انتخاب شده ({selectedCount})</div>
          <div className="flex flex-wrap gap-2">
            {services.map((service) => (
              <Badge key={service.id} variant="default" className="text-xs">
                {service.name}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </Panel>
  )
}
