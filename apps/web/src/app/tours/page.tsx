import type { Metadata } from "next";
import { Backpack } from "lucide-react";
import { CategoryHero, CategoryHeroInfo } from "@/components/shared/hero";
import ToursList from "@/components/tours/ToursList";
import { getTours } from "@/lib/api/tours";
import { faDigits } from "@/lib/api/hotels";

const TOUR_HERO_IMAGE = "/images/hero/Tours.png";

export const metadata: Metadata = {
  title: "تورهای مسافرتی | سفر بعدی ایرانیان",
  description: "بهترین تورهای داخلی و خارجی با قیمت مناسب، راهنمای فارسی و برنامه روزانه کامل.",
  openGraph: {
    title: "تورهای مسافرتی | سفر بعدی ایرانیان",
    description: "تورهای داخلی و خارجی با بهترین قیمت و خدمات کامل",
    images: [TOUR_HERO_IMAGE],
  },
};

export default async function ToursPage() {
  const tours = await getTours({ limit: 100 });

  return (
    <>
      <link rel="preload" as="image" href={TOUR_HERO_IMAGE} fetchPriority="high" />

      <CategoryHero
        image={TOUR_HERO_IMAGE}
        alt="تورهای مسافرتی داخلی و خارجی"
        srTitle="رزرو تورهای مسافرتی داخلی و خارجی - سفر بعدی ایرانیان"
      />

      <CategoryHeroInfo
        badge="تورهای مسافرتی"
        title="سفری بی‌دغدغه با تورهای منتخب ما"
        description="تورهای داخلی و خارجی با راهنمای مجرب، اقامتگاه‌های منتخب و برنامه‌ریزی دقیق روزانه. همین حالا تور مناسب خود را پیدا کنید."
        showFeatures={false}
      />

      <div className="ns-container py-5 md:py-12">
        {tours.length > 0 ? (
          <ToursList tours={tours} now={Date.now()} />
        ) : (
          <div className="text-center py-12 sm:py-16">
            <Backpack className="w-16 h-16 text-text-subtle mx-auto mb-4" />
            <h2 className="text-lg font-bold text-text-strong mb-2">توری یافت نشد</h2>
            <p className="text-sm text-text-muted">
              در حال حاضر {faDigits(0)} تور فعال وجود دارد. به‌زودی تورهای جدید اضافه می‌شوند.
            </p>
          </div>
        )}
      </div>
    </>
  );
}