import {
  Home, Plane, BedDouble, Backpack, Stamp, MapPin, UtensilsCrossed,
  Newspaper, BookOpen, Stethoscope, User, Phone, Compass, Building2,
  FileText, Shield, PlaneTakeoff, type LucideIcon,
} from "lucide-react";

/** نگاشت آیکون بر اساس URL — مشترک بین MobileMenu و ServicesSheet */
export const URL_ICON_MAP: Record<string, LucideIcon> = {
  "/": Home,
  "/flights": Plane,
  "/hotels": BedDouble,
  "/tours": Backpack,
  "/visas": Stamp,
  "/destinations": MapPin,
  "/magazine/guide": BookOpen,
  "/travelguide": BookOpen,
  "/airports": PlaneTakeoff,
  "/airport": PlaneTakeoff,
  "/restaurants": UtensilsCrossed,
  "/restaurant": UtensilsCrossed,
  "/hospitals": Stethoscope,
  "/hospital": Stethoscope,
  "/magazine/news": Newspaper,
  "/travelnews": Newspaper,
  "/about-us": Building2,
  "/about": Building2,
  "/contact-us": Phone,
  "/contact": Phone,
  "/terms": FileText,
  "/privacy": Shield,
};

export function getIconForUrl(url: string): LucideIcon {
  return URL_ICON_MAP[url] ?? Compass;
}