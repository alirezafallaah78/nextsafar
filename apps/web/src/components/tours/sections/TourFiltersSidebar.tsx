"use client";
import { SearchFilter } from "@/components/shared/filters";
import {
  MapPin, Tag, CalendarDays, Clock, Plane, TrainFront, Bus, Ship, Car,
  ConciergeBell, ShieldCheck, Coffee, UtensilsCrossed, Moon, BusFront,
  Stamp, Ticket, Building2, Star, Wallet, Users, BadgePercent, CalendarClock,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import CategoryFiltersSidebar from "@/components/shared/filters/CategoryFiltersSidebar";
import type { FilterConfig } from "@/components/shared/filters/CategoryFiltersSidebar";
import {
  DEPARTURE_OPTIONS, priceFilterActive,
  type TourFiltersState, type TourFilterOptions,
} from "../filters/tour-filter-engine";

const TRANSPORT_ICON: Record<string, LucideIcon> = { AIR: Plane, TRAIN: TrainFront, BUS: Bus, SHIP: Ship, VAN: Car };
const SERVICE_ICON: Record<string, LucideIcon> = {
  GUIDE: ConciergeBell, INSURANCE: ShieldCheck, BREAKFAST: Coffee, LUNCH: UtensilsCrossed,
  DINNER: Moon, TRANSFER: BusFront, VISA: Stamp, ENTRY: Ticket, CITY: Building2,
  FLIGHT: Plane, HOTEL: Building2,
};
const AVAILABILITY_ICON: Record<string, LucideIcon> = { any: Users, available: Users, limited: BadgePercent };

interface Props {
  searchValue?: string;
  onSearchChange?: (v: string) => void;
  filters: TourFiltersState;
  onChange: (f: TourFiltersState) => void;
  options: TourFilterOptions;
  filteredCount: number;
  compact?: boolean;
}

/** فیلتر تور — کامپوننت مادر + گزینه‌های برگرفته از داده‌ی واقعی */
export default function TourFiltersSidebar({ searchValue, onSearchChange, filters, onChange, options, filteredCount, compact = false }: Props) {
  const config: FilterConfig[] = [];

  if (options.destinations.length > 0) {
    config.push({
      type: "chips", stateKey: "destinations", title: "مقصد", columns: 2, unitLabel: "تور",
      icon: <MapPin className="h-3.5 w-3.5" />,
      options: options.destinations.map((d) => ({ ...d, icon: MapPin })),
    });
  }

  if (options.months.length > 0) {
    config.push({
      type: "chips", stateKey: "months", title: "ماه حرکت", columns: 2, unitLabel: "تور",
      icon: <CalendarDays className="h-3.5 w-3.5" />,
      options: options.months.map((m) => ({ ...m, icon: CalendarDays })),
    });
  }

  if (options.durations.length > 0) {
    config.push({
      type: "chips", stateKey: "durations", title: "مدت سفر", columns: 2, unitLabel: "تور",
      icon: <Clock className="h-3.5 w-3.5" />,
      options: options.durations.map((d) => ({ ...d, icon: Clock })),
    });
  }

  if (options.bounds[1] > options.bounds[0]) {
    config.push({
      type: "price-range", stateKey: "priceRange",
      title: "محدوده قیمت (هر نفر)",
      icon: <Wallet className="h-3.5 w-3.5" />,
      min: options.bounds[0], max: options.bounds[1], step: options.step,
    });
  }

  if (options.services.length > 0) {
    config.push({
      type: "chips", stateKey: "services", title: "خدمات شامل", columns: 2, unitLabel: "تور",
      icon: <ConciergeBell className="h-3.5 w-3.5" />,
      options: options.services.map((s) => ({ ...s, icon: SERVICE_ICON[s.id] ?? ConciergeBell })),
    });
  }

  if (options.transports.length > 0) {
    config.push({
      type: "chips", stateKey: "transports", title: "حمل‌ونقل", columns: 2, unitLabel: "تور",
      icon: <Plane className="h-3.5 w-3.5" />,
      options: options.transports.map((t) => ({ ...t, icon: TRANSPORT_ICON[t.id] ?? Plane })),
    });
  }

  if (options.hotelStars.length > 0) {
    config.push({
      type: "chips", stateKey: "hotelStars", title: "درجه اقامت", columns: 2, unitLabel: "تور",
      icon: <Star className="h-3.5 w-3.5" />,
      options: options.hotelStars.map((s) => ({ ...s, icon: Star })),
    });
  }

  if (options.categories.length > 0) {
    config.push({
      type: "chips", stateKey: "categories", title: "دسته‌بندی", columns: 2, unitLabel: "تور",
      defaultOpen: false,
      icon: <Tag className="h-3.5 w-3.5" />,
      options: options.categories.map((c) => ({ ...c, icon: Tag })),
    });
  }

  if (options.showAvailability) {
    config.push({
      type: "segment", stateKey: "availability", title: "ظرفیت", defaultValue: "any",
      icon: <Users className="h-3.5 w-3.5" />,
      options: options.availability
        .filter((a) => a.value === "any" || a.count > 0)
        .map((a) => ({ value: a.value, label: a.label, count: a.count, icon: AVAILABILITY_ICON[a.value] ?? Users })),
    });
  }

  if (options.showDeparture) {
    config.push({
      type: "segment", stateKey: "departure", title: "نزدیک‌ترین حرکت", defaultValue: "any",
      icon: <CalendarClock className="h-3.5 w-3.5" />,
      options: DEPARTURE_OPTIONS.map((d) => ({ ...d, icon: CalendarClock })),
    });
  }

  if (options.showDiscount) {
    config.push({
      type: "toggle", stateKey: "discountedOnly",
      label: "فقط تورهای تخفیف‌دار",
      description: "تورهایی که درصد تخفیف فعال دارند",
      toggleIcon: BadgePercent,
      count: options.discountedCount,
    });
  }

  const sidebarFilters: TourFiltersState = {
    ...filters,
    priceRange: priceFilterActive(filters, options.bounds) || filters.priceRange[1] > 0 ? filters.priceRange : options.bounds,
  };

  return (
    <CategoryFiltersSidebar
      filters={sidebarFilters}
      onChange={onChange}
      filterConfig={config}
      totalCount={options.total}
      filteredCount={filteredCount}
      compact={compact}
    />
  );
}
