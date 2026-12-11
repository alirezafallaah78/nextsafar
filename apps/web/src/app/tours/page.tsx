import type { Metadata } from "next";
import { Backpack } from "lucide-react";
import { CategoryHero, CategoryHeroInfo } from "@/components/shared/hero";
import ToursList from "@/components/tours/ToursList";
import { getTours } from "@/lib/api/tours";
import { faDigits } from "@/lib/api/hotels";

const TOUR_HERO_IMAGE = "/images/hero/Travel-Guide.png";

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
  const tours = await getTours();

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

      <div className="ns-container py-8 md:py-12">
        <div className="flex items-center justify-between gap-3 mb-6">
          <h2 className="text-lg md:text-xl font-extrabold text-text-strong">
            {faDigits(tours.length)} تور فعال
          </h2>
        </div>

        {tours.length > 0 ? (
          <ToursList tours={tours} />
        ) : (
          <div className="text-center py-16">
            <Backpack className="w-16 h-16 text-text-subtle mx-auto mb-4" />
            <h2 className="text-lg font-bold text-text-strong mb-2">توری یافت نشد</h2>
            <p className="text-sm text-text-muted">
              در حال حاضر هیچ تور فعالی وجود ندارد. به‌زودی تورهای جدید اضافه می‌شوند.
            </p>
          </div>
        )}
      </div>
    </>
  );
}