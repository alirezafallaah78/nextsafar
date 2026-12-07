import type { Metadata } from "next";
import { Backpack } from "lucide-react";
import { TourCard } from "@/components/shared/cards";
import toursData from "@/data/tours.json";
import { faDigits } from "@/lib/api/hotels";
import type { Tour } from "@/types/destination";

export const metadata: Metadata = {
  title: "تورهای مسافرتی | سفر بعدی",
  description: "بهترین تورهای داخلی و خارجی با قیمت مناسب",
};

export default function ToursPage() {
  const tours = (toursData.tours || []) as Tour[];

  return (
    <div className="ns-container py-8 md:py-12">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-xl bg-tour/10 flex items-center justify-center">
            <Backpack className="w-6 h-6 text-tour" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-text-strong">
              تورهای مسافرتی
            </h1>
            <p className="text-sm text-text-muted">
              {faDigits(tours.length)} تور داخلی و خارجی
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
        {tours.map((tour) => (
          <TourCard key={tour.id} tour={tour} />
        ))}
      </div>

      {tours.length === 0 && (
        <div className="text-center py-16">
          <Backpack className="w-16 h-16 text-text-subtle mx-auto mb-4" />
          <h2 className="text-lg font-bold text-text-strong mb-2">توری یافت نشد</h2>
          <p className="text-sm text-text-muted">به زودی تورهای جدید اضافه می‌شوند</p>
        </div>
      )}
    </div>
  );
}