import Link from "next/link";
import Image from "next/image";
import { BedDouble, MapPin, Star, ChevronLeft } from "lucide-react";
import { faDigits } from "@/lib/api/hotels";
import type { ApiTourHotelRelation, ApiTourHotel } from "@/types/tour";

function galleryUrls(h: ApiTourHotel): string[] {
  const g = h.galleryImages;
  if (!Array.isArray(g)) return [];
  return g.map((x) => (typeof x === "string" ? x : (x as any)?.url)).filter(Boolean);
}

export default function TourHotels({ relations }: { relations: ApiTourHotelRelation[] }) {
  const hotels = [...relations].sort((a, b) => a.priority - b.priority).map((r) => r.hotel);
  if (hotels.length === 0) return null;

  return (
    <section>
      <h2 className="text-lg md:text-xl font-extrabold text-text-strong mb-4 flex items-center gap-2">
        <BedDouble className="w-5 h-5 text-tour" /> هتل‌های این تور
      </h2>

      <div className="space-y-4">
        {hotels.map((h) => {
          const imgs = galleryUrls(h);
          const cover = h.featuredImage || imgs[0];
          return (
            <div key={h.id} className="rounded-lg border border-border bg-white overflow-hidden">
              <div className="flex flex-col sm:flex-row">
                {/* تصویر */}
                <div className="relative sm:w-[220px] aspect-[16/10] sm:aspect-auto bg-bg-sec shrink-0">
                  {cover ? (
                    <Image src={cover} alt={h.name} fill sizes="(max-width:640px) 100vw, 220px" className="object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center"><BedDouble className="w-8 h-8 text-text-subtle" /></div>
                  )}
                </div>

                {/* اطلاعات */}
                <div className="flex-1 min-w-0 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm md:text-base font-extrabold text-text-strong truncate">{h.name}</h3>
                      {(h.city || h.country) && (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-text-muted">
                          <MapPin className="w-3.5 h-3.5" /> {[h.city, h.country].filter(Boolean).join("، ")}
                        </p>
                      )}
                    </div>
                    {h.rating ? (
                      <span className="shrink-0 px-2 py-1 rounded-md bg-success/10 text-success text-xs font-black">
                        {faDigits(h.rating.toFixed(1))}
                      </span>
                    ) : null}
                  </div>

                  {!!h.stars && (
                    <div className="mt-2 flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={i < (h.stars ?? 0) ? "w-3.5 h-3.5 fill-warning text-warning" : "w-3.5 h-3.5 text-border"} />
                      ))}
                    </div>
                  )}

                  {h.shortDescription && (
                    <p className="mt-2 text-xs text-text-muted leading-6 line-clamp-2">{h.shortDescription}</p>
                  )}

                  {/* نوار تصاویر گالری (از Core، حداکثر ۴) */}
                  {imgs.length > 1 && (
                    <div className="mt-3 flex gap-1.5">
                      {imgs.slice(0, 4).map((u, i) => (
                        <div key={i} className="relative w-14 h-10 rounded-md overflow-hidden bg-bg-sec">
                          <Image src={u} alt="" fill sizes="56px" className="object-cover" />
                        </div>
                      ))}
                    </div>
                  )}

                  <Link
                    href={`/hotels/${h.slug}`}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-tour hover:underline"
                  >
                    مشاهده کامل هتل و گالری <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}