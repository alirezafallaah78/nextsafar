import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock, MapPin, Plane, Home, BedDouble, CalendarDays, type LucideIcon } from "lucide-react";
import BreadcrumbNav from "@/components/shared/common/BreadcrumbNav";
import TourDetailView from "@/components/tours/detail/TourDetailView";
import { getTourBySlug, getTours, extractTourImages, minTourPrice, TOUR_KIND_LABEL, tourNights } from "@/lib/api/tours";
import { faDigits } from "@/lib/api/hotels";
import { formatJalaliDate } from "@/lib/utils/jalali";
import { activeTourDates } from "@/lib/pricing/tour-rates";

interface Props { params: Promise<{ slug: string }> }
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://nextsafar.com";

export async function generateStaticParams() {
  const tours = await getTours({ limit: 100 });
  return tours.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);
  if (!tour) return { title: "تور یافت نشد" };
  const img = extractTourImages(tour.images)[0];
  return {
    title: `${tour.title} | سفر بعدی ایرانیان`,
    description: tour.description?.slice(0, 160) || "",
    alternates: { canonical: `${SITE_URL}/tours/${tour.slug}` },
    openGraph: { title: tour.title, description: tour.description?.slice(0, 160) || "", ...(img ? { images: [img] } : {}) },
  };
}

type Fact = { icon: LucideIcon; label: string; value: string };
function FactChip({ icon: Icon, label, value }: Fact) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-white px-3 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-tour/10 text-tour"><Icon className="h-4 w-4" /></span>
      <span className="min-w-0">
        <span className="block text-[12px] text-text-subtle">{label}</span>
        <span className="block truncate text-[13px] font-bold text-text-strong">{value}</span>
      </span>
    </div>
  );
}

export default async function TourDetailPage({ params }: Props) {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);
  if (!tour) notFound();

  const images = extractTourImages(tour.images);
  const price = minTourPrice(tour);
  const nextDate = activeTourDates(tour)[0];
  const hotelCount = tour.hotelRelations?.length ?? 0;

  const facts: Fact[] = [];
  if (tourNights(tour) > 0) facts.push({ icon: Clock, label: "مدت سفر", value: `${faDigits(tourNights(tour))} شب و ${faDigits(tour.durationDays || tourNights(tour) + 1)} روز` });
  if (tour.destination) facts.push({ icon: MapPin, label: "مقصد", value: tour.destination.name });
  if (tour.transportType) facts.push({ icon: Plane, label: "حمل‌ونقل", value: tour.transportType });
  if (hotelCount > 0) facts.push({ icon: BedDouble, label: "هتل‌ها", value: `${faDigits(hotelCount)} هتل` });
  if (nextDate) facts.push({ icon: CalendarDays, label: "نزدیک‌ترین حرکت", value: faDigits(formatJalaliDate(new Date(nextDate.startDate))) });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristTrip", name: tour.title, description: tour.description?.slice(0, 300) || undefined,
        image: images.slice(0, 5), touristType: tour.category?.name || undefined,
        offers: price > 0 ? { "@type": "Offer", price, priceCurrency: tour.primaryCurrency || "IRR", availability: "https://schema.org/InStock", url: `${SITE_URL}/tours/${tour.slug}` } : undefined,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "خانه", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "تورها", item: `${SITE_URL}/tours` },
          { "@type": "ListItem", position: 3, name: tour.title, item: `${SITE_URL}/tours/${tour.slug}` },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-white pb-24 lg:pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="ns-container py-6 md:py-8">
        <BreadcrumbNav items={[{ label: "خانه", href: "/", icon: Home }, { label: "تورها", href: "/tours" }, { label: tour.title, href: "" }]} />

        <header className="rounded-2xl border border-border/60 bg-gradient-to-b from-bg-sec/70 to-white p-5 shadow-sm md:p-7">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {tour.tourKind && tour.tourKind !== "SINGLE" && (
              <span className="rounded-full bg-tour px-3 py-1 text-[12px] font-bold text-white">{TOUR_KIND_LABEL[tour.tourKind] || tour.tourKind}</span>
            )}
            {tour.category && <span className="rounded-full bg-tour/10 px-3 py-1 text-[12px] font-bold text-tour">{tour.category.name}</span>}
          </div>
          <h1 className="text-2xl font-extrabold leading-tight text-text-strong md:text-3xl lg:text-[34px]">{tour.title}</h1>
          {facts.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {facts.map((f) => <FactChip key={f.label} {...f} />)}
            </div>
          )}
        </header>

        <div className="mt-6 md:mt-6">
          <TourDetailView tour={tour} now={Date.now()} />
        </div>
      </div>
    </div>
  );
}
