"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Hotel } from "@/types/hotel";
import HotelHeader from "./HotelHeader";
import HotelHeroGallery from "./HotelHeroGallery";
import BookingSidebar from "./BookingSidebar";
import HotelAbout from "./HotelAbout";
import HotelAmenities from "./HotelAmenities";
import HotelRestaurants from "./HotelRestaurants";
import HotelReviewsSection from "./HotelReviewsSection";
import HotelPolicies from "./HotelPolicies";
import FAQSection from "@/components/shared/sections/FAQSection";
import type { FAQItem } from "@/components/shared/sections/FAQSection";
import SimilarHotels from "./SimilarHotels";
import { WeatherWidget } from "@/components/shared/weather";
import NearbyPlacesSection from "@/components/shared/sections/NearbyPlacesSection";

const TABS = [
  { id: "summary", label: "خلاصه" },
  { id: "amenities", label: "امکانات" },
  { id: "restaurants", label: "رستوران‌ها" },
  { id: "nearby", label: "موقعیت" },
  { id: "reviews", label: "نظرات" },
  { id: "policies", label: "قوانین" },
];

interface Props {
  hotel: Hotel;
  similarHotels?: Hotel[];
  regionHotels?: Hotel[];
}

/* ═══ سؤالات متداول — فقط از داده واقعی هتل ساخته می‌شود ═══ */
function buildFaqItems(hotel: Hotel): FAQItem[] {
  const items: FAQItem[] = [];
  const has = (k: string) => hotel.amenities.includes(k);

  if (hotel.checkin || hotel.checkout) {
    items.push({
      q: "ساعت ورود و خروج هتل چیست؟",
      a: `ورود از ساعت ${hotel.checkin || "۱۴:۰۰"} و خروج تا ساعت ${hotel.checkout || "۱۲:۰۰"} امکان‌پذیر است.`,
    });
  }
  if (has("hotel_airport_shuttle_service") || has("hotel_shuttle_service")) {
    items.push({ q: "آیا هتل ترانسفر فرودگاهی ارائه می‌دهد؟", a: "بله، این هتل سرویس رفت‌وبرگشت فرودگاهی دارد. برای هماهنگی با پذیرش تماس بگیرید." });
  }
  if (has("hotel_kids_club") || has("hotel_family_rooms") || has("hotel_playground")) {
    items.push({ q: "آیا هتل برای کودکان مناسب است؟", a: "بله، این هتل امکانات ویژه کودکان (باشگاه کودکان / اتاق خانوادگی / زمین بازی) دارد." });
  }
  if (has("hotel_Private_beach_area") || has("hotel_Beachfront")) {
    items.push({ q: "آیا هتل ساحل اختصاصی دارد؟", a: "بله، این هتل در کنار ساحل قرار دارد و ساحل اختصاصی برای مهمانان فراهم است." });
  }
  if (has("hotel_free_breakfast")) {
    items.push({ q: "آیا صبحانه رایگان است؟", a: "بله، صبحانه رایگان برای مهمانان این هتل سرو می‌شود." });
  }
  if (hotel.policies?.pet_policy || hotel.policies?.pets_rules) {
    items.push({ q: "قوانین حیوانات خانگی چیست؟", a: hotel.policies.pet_policy || hotel.policies.pets_rules || "" });
  }
  return items.filter((i) => i.a.trim().length > 0);
}

export default function HotelDetailPage({ hotel, similarHotels = [], regionHotels = [] }: Props) {
  const faqItems = buildFaqItems(hotel);
  const hasCoords = hotel.coordinates.lat !== 0 && hotel.coordinates.lng !== 0;

  return (
    <div className="min-h-screen bg-white">
      <HotelHeader hotel={hotel} />

      <div className="ns-container pb-24 md:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          {/* ═══ MAIN COLUMN ═══ */}
          <div className="min-w-0 space-y-6 md:space-y-0">
            <HotelHeroGallery
              images={hotel.gallery?.length ? hotel.gallery : [hotel.image]}
              title={hotel.title}
            />

            <div className="space-y-8 md:space-y-12">
              <nav className="sticky top-[78px] md:top-[135px] z-30 bg-white/95 backdrop-blur border-b border-border">
                <div className="ns-container">
                  <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0">
                    {TABS.map((t, i) => (
                      <a
                        key={t.id}
                        href={`#${t.id}`}
                        className={`relative py-3 text-[13px] md:text-sm font-bold whitespace-nowrap transition shrink-0 ${
                          i === 0 ? "text-primary" : "text-text-muted hover:text-primary"
                        }`}
                      >
                        {t.label}
                        {i === 0 && (
                          <span className="absolute bottom-0 inset-x-0 h-0.5 bg-primary rounded-full" />
                        )}
                      </a>
                    ))}
                  </div>
                </div>
              </nav>

              <div id="summary" />
              <HotelAbout hotel={hotel} />

              <div className="lg:hidden mt-6">
                <BookingSidebar hotel={hotel} regionHotels={regionHotels} />
              </div>

              <HotelAmenities hotel={hotel} useTestData={false} />
              <HotelRestaurants hotel={hotel} />
              <NearbyPlacesSection
                postType="hotel"
                slug={hotel.slug}
                currentPlaceKey={hotel.slug}
                coordinates={hotel.coordinates}
                title="موقعیت و جاذبه‌های اطراف هتل"
              />
              <HotelReviewsSection hotel={hotel} />
              <HotelPolicies hotel={hotel} />
            </div>

            {hasCoords && (
              <section className="mt-8 md:mt-12">
                <WeatherWidget
                  lat={hotel.coordinates.lat}
                  lng={hotel.coordinates.lng}
                  cityName={hotel.city_name || hotel.city}
                  showForecast
                />
              </section>
            )}

            {faqItems.length > 0 && (
              <div className="mt-8 md:mt-12">
                <section>
                  <div className="flex items-center justify-between gap-3 mb-5 md:mb-6">
                    <div className="min-w-0">
                      <h2 className="ns-section-title !mb-1">سؤالات متداول</h2>
                      <p className="text-xs md:text-sm text-text-muted">
                        پاسخ به رایج‌ترین پرسش‌های مسافران این هتل
                      </p>
                    </div>
                  </div>
                  <FAQSection
                    items={faqItems}
                    supportText="سوال دیگه‌ای دارید؟ تیم پشتیبانی ما ۲۴ ساعته آماده پاسخگویی است"
                    supportPhone="+982191001234"
                    showNumbers
                  />
                </section>
              </div>
            )}

            {similarHotels.length > 0 && (
              <section className="mt-8 md:mt-12">
                <div className="flex items-center justify-between gap-3 mb-5 md:mb-6">
                  <div className="min-w-0">
                    <h2 className="ns-section-title !mb-1">هتل‌های مشابه</h2>
                    <p className="text-xs md:text-sm text-text-muted">
                      شاید این هتل‌ها هم برای شما جذاب باشد
                    </p>
                  </div>
                  <Link
                    href="/hotels"
                    className="flex items-center gap-1.5 shrink-0 whitespace-nowrap px-3 py-1.5 md:px-4 md:py-2 rounded-sm border border-border bg-white text-[11px] md:text-xs font-bold text-text-muted hover:border-primary hover:text-primary-dark hover:bg-primary-lightest/30 transition"
                  >
                    مشاهده همه
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
                <SimilarHotels hotels={similarHotels} showHeader={false} />
              </section>
            )}
          </div>

          {/* ═══ SIDEBAR دسکتاپ ═══ */}
          <aside className="hidden lg:block lg:sticky lg:top-[150px] lg:max-h-[calc(100vh-174px)] lg:overflow-y-auto scrollbar-hide">
            <BookingSidebar hotel={hotel} regionHotels={regionHotels} />
          </aside>
        </div>
      </div>
    </div>
  );
}