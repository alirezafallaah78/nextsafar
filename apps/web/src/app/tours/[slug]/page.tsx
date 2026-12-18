import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  Clock, Plane, MapPin, Check, X, ChevronLeft,
} from "lucide-react";
import {
  getTourBySlug,
  getTours,
  extractTourImages,
  splitTourServices,
  minTourPrice,
} from "@/lib/api/tours";
import { faDigits } from "@/lib/api/hotels";
import TourHotels from "@/components/tours/TourHotels";
import TourKindSections from "@/components/tours/TourKindSections";
import TourBookingPanel from "@/components/tours/TourBookingPanel";
import { TOUR_KIND_LABEL } from "@/lib/api/tours";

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

  return {
    title: `${tour.title} | سفر بعدی ایرانیان`,
    description: tour.description?.slice(0, 160) || "",
    alternates: { canonical: `${SITE_URL}/tours/${tour.slug}` },
    openGraph: {
      title: tour.title,
      description: tour.description?.slice(0, 160) || "",
      images: [extractTourImages(tour.images)[0] || ""],
    },
  };
}

export default async function TourDetailPage({ params }: Props) {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);

  if (!tour) notFound();

  const images = extractTourImages(tour.images);
  const { included, excluded } = splitTourServices(tour);

  const price = minTourPrice(tour);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristTrip",
        name: tour.title,
        description: tour.description?.slice(0, 300) || undefined,
        image: images.slice(0, 5),
        touristType: tour.category?.name || undefined,
        offers: price > 0 ? {
          "@type": "Offer", price, priceCurrency: tour.primaryCurrency || "IRR",
          availability: "https://schema.org/InStock", url: `${SITE_URL}/tours/${tour.slug}`,
        } : undefined,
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
    <div className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {/* Hero */}
      <div className="relative h-[300px] md:h-[450px] w-full bg-bg-sec">
        {images[0] ? (
          <Image
            src={images[0]}
            alt={tour.title}
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Plane className="w-20 h-20 text-tour/40" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 ns-container pb-6">
          <nav className="flex items-center gap-1.5 text-white/80 text-[12px] md:text-xs mb-3">
            <Link href="/" className="hover:text-white">خانه</Link>
            <ChevronLeft className="w-3 h-3 rtl:rotate-180" />
            <Link href="/tours" className="hover:text-white">تورها</Link>
            <ChevronLeft className="w-3 h-3 rtl:rotate-180" />
            <span className="text-white truncate">{tour.title}</span>
          </nav>
          <h1 className="text-xl md:text-3xl font-extrabold text-white leading-tight">
            {tour.title}
          </h1>
        </div>
      </div>

      <div className="ns-container py-8 md:py-12">
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {tour.tourKind && tour.tourKind !== "SINGLE" && (
            <span className="px-3 py-1.5 rounded-full bg-tour text-white text-xs font-bold">{TOUR_KIND_LABEL[tour.tourKind] || tour.tourKind}</span>
          )}
          {tour.category && (
            <span className="px-3 py-1.5 rounded-full bg-tour/10 text-tour text-xs font-bold">
              {tour.category.name}
            </span>
          )}
          {tour.durationDays && (
            <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-bg-sec text-xs font-bold text-text">
              <Clock className="w-3.5 h-3.5 text-tour" />
              {faDigits(tour.durationDays)} روز / {faDigits(tour.durationNights || 0)} شب
            </span>
          )}
          {tour.transportType && (
            <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-bg-sec text-xs font-bold text-text">
              <Plane className="w-3.5 h-3.5 text-tour" />
              {tour.transportType}
            </span>
          )}
          {tour.destination && (
            <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-bg-sec text-xs font-bold text-text">
              <MapPin className="w-3.5 h-3.5 text-tour" />
              {tour.destination.name}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 items-start">
          {/* Main Content */}
          <div className="min-w-0 space-y-8">
            {tour.description && (
              <section>
                <h2 className="text-lg md:text-xl font-extrabold text-text-strong mb-4">
                  درباره تور
                </h2>
                <p className="text-sm text-text leading-8 whitespace-pre-line">
                  {tour.description}
                </p>
              </section>
            )}

            <TourKindSections tour={tour} />

            {/* Itinerary */}
            {tour.itineraries && tour.itineraries.length > 0 && (
              <section>
                <h2 className="text-lg md:text-xl font-extrabold text-text-strong mb-4">
                  برنامه سفر
                </h2>
                <div className="space-y-4">
                  {tour.itineraries.map((it) => (
                    <div key={it.dayNumber} className="rounded-lg border border-border p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-1 rounded-md bg-tour/10 text-tour text-xs font-bold">
                          روز {faDigits(it.dayNumber)}
                        </span>
                        <h3 className="text-sm font-bold text-text-strong">{it.title}</h3>
                      </div>
                      <p className="text-xs text-text-muted leading-6">{it.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Services */}
            {(included.length > 0 || excluded.length > 0) && (
              <section>
                <h2 className="text-lg md:text-xl font-extrabold text-text-strong mb-4">
                  خدمات تور
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {included.length > 0 && (
                    <div className="rounded-lg border border-border p-4 bg-success/5">
                      <h3 className="text-sm font-bold text-text-strong mb-3 flex items-center gap-2">
                        <Check className="w-4 h-4 text-success" /> شامل می‌شود
                      </h3>
                      <ul className="space-y-2">
                        {included.map((s, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-text">
                            <span className="w-1.5 h-1.5 rounded-full bg-success mt-1.5 shrink-0" /> {s.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {excluded.length > 0 && (
                    <div className="rounded-lg border border-border p-4 bg-danger/5">
                      <h3 className="text-sm font-bold text-text-strong mb-3 flex items-center gap-2">
                        <X className="w-4 h-4 text-danger" /> شامل نمی‌شود
                      </h3>
                      <ul className="space-y-2">
                        {excluded.map((s, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-text">
                            <span className="w-1.5 h-1.5 rounded-full bg-danger mt-1.5 shrink-0" /> {s.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Hotels (از بک‌اند Core) */}
            {tour.hotelRelations && tour.hotelRelations.length > 0 && (
              <TourHotels relations={tour.hotelRelations} />
            )}

            {/* Gallery */}
            {images.length > 1 && (
              <section>
                <h2 className="text-lg md:text-xl font-extrabold text-text-strong mb-4">
                  گالری تصاویر
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {images.slice(0, 6).map((img, i) => (
                    <div key={i} className="relative aspect-[4/3] rounded-lg overflow-hidden bg-bg-sec">
                      <Image src={img} alt={`${tour.title} - ${i + 1}`} fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover" />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="lg:sticky lg:top-6 space-y-4">
            <TourBookingPanel tour={tour} now={Date.now()} />
          </aside>
        </div>
      </div>
    </div>
  );
}