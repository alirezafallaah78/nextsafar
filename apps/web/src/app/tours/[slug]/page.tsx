import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ChevronLeft, Clock, Plane, MapPin, Calendar, Check, X } from "lucide-react";
import { getTourBySlug, getTours } from "@/lib/api/tours";
import { faDigits } from "@/lib/api/hotels";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const tours = await getTours();
  return tours.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);
  if (!tour) return { title: "تور یافت نشد" };

  return {
    title: `${tour.title} | سفر بعدی ایرانیان`,
    description: tour.description.slice(0, 160),
    openGraph: {
      title: tour.title,
      description: tour.description.slice(0, 160),
      images: [tour.image],
    },
  };
}

export default async function TourDetailPage({ params }: Props) {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);

  if (!tour) notFound();

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <div className="relative h-[300px] md:h-[450px] w-full bg-bg-sec">
        <Image
          src={tour.image}
          alt={tour.title}
          fill
          sizes="100vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 ns-container pb-6">
          <nav className="flex items-center gap-1.5 text-white/80 text-[11px] md:text-xs mb-3">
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
          {tour.category && (
            <span className="px-3 py-1.5 rounded-full bg-tour/10 text-tour text-xs font-bold">
              {tour.category}
            </span>
          )}
          {tour.durationDays > 0 && (
            <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-bg-sec text-xs font-bold text-text">
              <Clock className="w-3.5 h-3.5 text-tour" />
              {faDigits(tour.durationDays)} روز / {faDigits(tour.durationNights)} شب
            </span>
          )}
          {tour.transportType && (
            <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-bg-sec text-xs font-bold text-text">
              <Plane className="w-3.5 h-3.5 text-tour" />
              {tour.transportType}
            </span>
          )}
          {tour.destinationName && (
            <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-bg-sec text-xs font-bold text-text">
              <MapPin className="w-3.5 h-3.5 text-tour" />
              {tour.destinationName}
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

            {/* Gallery */}
            {tour.gallery.length > 1 && (
              <section>
                <h2 className="text-lg md:text-xl font-extrabold text-text-strong mb-4">
                  گالری تصاویر
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {tour.gallery.slice(0, 6).map((img, i) => (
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
            <div className="rounded-lg border border-border bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-border bg-bg-sec flex items-center gap-2">
                <Calendar className="w-4 h-4 text-tour" />
                <h3 className="text-sm font-extrabold text-text-strong">جزئیات تور</h3>
              </div>
              <div className="p-4 space-y-3">
                {tour.nextDate && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-muted">شروع تور</span>
                    <span className="font-bold text-text-strong">
                      {new Date(tour.nextDate).toLocaleDateString("fa-IR")}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-muted">قیمت نفری از</span>
                  <span className="font-black text-tour text-base">{tour.priceFormatted}</span>
                </div>
              </div>
            </div>

            <Link
              href="/contact-us"
              className="block w-full text-center py-3 rounded-lg bg-tour hover:bg-tour/90 text-white text-sm font-black shadow-md transition"
            >
              درخواست رزرو تور
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}