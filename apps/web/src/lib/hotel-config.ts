import {
  Wifi, Waves, Car, Utensils, Dumbbell, Coffee, Sparkles, Plane,
} from "lucide-react";

type AmenityDef = { icon: React.ComponentType<{ className?: string }>; label: string };

export const AMENITY_CONFIG: Record<string, AmenityDef> = {
  // کلیدهای کوتاه (legacy)
  wifi: { icon: Wifi, label: "وای‌فای" },
  pool: { icon: Waves, label: "استخر" },
  parking: { icon: Car, label: "پارکینگ" },
  restaurant: { icon: Utensils, label: "رستوران" },
  gym: { icon: Dumbbell, label: "باشگاه" },
  spa: { icon: Sparkles, label: "اسپا" },
  beach: { icon: Waves, label: "ساحل" },
  bar: { icon: Coffee, label: "کافه" },
  airport_transfer: { icon: Plane, label: "ترانسفر" },

  // کلیدهای کامل متاباکس پلاگین
  hotel_wifi: { icon: Wifi, label: "وای‌فای رایگان" },
  hotel_outdoor_pool: { icon: Waves, label: "استخر روباز" },
  hotel_Indoor_pool: { icon: Waves, label: "استخر سرپوشیده" },
  hotel_heated_pool: { icon: Waves, label: "استخر آب گرم" },
  hotel_free_parking: { icon: Car, label: "پارکینگ رایگان" },
  hotel_valet_parking: { icon: Car, label: "پارکینگ اختصاصی" },
  hotel_restaurant: { icon: Utensils, label: "رستوران" },
  hotel_fitness_center: { icon: Dumbbell, label: "سالن بدنسازی" },
  hotel_fitness: { icon: Dumbbell, label: "تناسب اندام" },
  hotel_spa: { icon: Sparkles, label: "اسپا و ماساژ" },
  hotel_Private_beach_area: { icon: Waves, label: "ساحل خصوصی" },
  hotel_Beachfront: { icon: Waves, label: "کنار ساحل" },
  hotel_bar: { icon: Coffee, label: "بار" },
  hotel_airport_shuttle_service: { icon: Plane, label: "سرویس فرودگاه" },
  hotel_shuttle_service: { icon: Plane, label: "سرویس رفت‌وبرگشت" },
  hotel_free_breakfast: { icon: Utensils, label: "صبحانه رایگان" },
  hotel_air_conditioning: { icon: Sparkles, label: "تهویه مطبوع" },
  hotel_kids_club: { icon: Sparkles, label: "باشگاه کودکان" },
  hotel_family_rooms: { icon: Sparkles, label: "اتاق خانوادگی" },
  hotel_pet_friendly: { icon: Sparkles, label: "پذیرش حیوانات" },
  hotel_Wheelchair_accessible: { icon: Sparkles, label: "دسترسی ویلچر" },
  hotel_room_servies: { icon: Utensils, label: "سرویس اتاق" },
  hotel_24_hour_reception: { icon: Sparkles, label: "پذیرش ۲۴ ساعته" },
  hotel_sauna: { icon: Sparkles, label: "سونا" },
  hotel_jacuzzi: { icon: Waves, label: "جکوزی" },
};

export function getAmenityLabel(key: string): string {
  return AMENITY_CONFIG[key]?.label || key;
}