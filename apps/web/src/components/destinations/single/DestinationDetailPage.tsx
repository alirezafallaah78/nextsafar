"use client";

import type { Destination } from "@/types/destination";
import type { ApiTour } from "@/types/tour";
import TabsNav from "@/components/shared/common/TabsNav";
import DestinationHeader from "./DestinationHeader";
import DestinationHeroGallery from "./DestinationHeroGallery";
import DestinationAbout from "./DestinationAbout";
import DestinationHighlights from "./DestinationHighlights";
import DestinationPolicies from "./DestinationPolicies";
import NearbyPlacesSection from "@/components/shared/sections/NearbyPlacesSection";
import SimilarDestinations from "./SimilarDestinations";
import RelatedTours from "./RelatedTours";
import { WeatherWidget } from "@/components/shared/weather";
import DestinationInfoSidebar from "./DestinationInfoSidebar";

const TABS = [
  { id: "summary", label: "خلاصه" },
  { id: "highlights", label: "نکات برجسته" },
  { id: "nearby", label: "موقعیت" },
  { id: "policies", label: "اطلاعات کاربردی" },
  { id: "weather", label: "آب و هوا" },
];

interface Props {
  destination: Destination;
  similarDestinations?: Destination[];
  regionDestinations?: Destination[];
  relatedTours?: ApiTour[];
}

export default function DestinationDetailPage({
  destination,
  similarDestinations = [],
  regionDestinations = [],
  relatedTours = [],
}: Props) {
  const images =
    destination.gallery && destination.gallery.length > 0
      ? destination.gallery
      : [destination.image];

  const hasCoords = destination.coordinates.lat !== 0 && destination.coordinates.lng !== 0;

  return (
    <div className="min-h-screen bg-white">
      <DestinationHeader destination={destination} />

      <div className="ns-container pb-24 md:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          <div className="min-w-0 space-y-6 md:space-y-0">
            <DestinationHeroGallery images={images} title={destination.title} />

            <div className="space-y-5 md:space-y-6 mt-4 md:mt-0">
              <TabsNav items={TABS} mode="scroll" sticky />

              <div id="summary" />
              <DestinationAbout destination={destination} />

              <div className="lg:hidden mt-6">
                <DestinationInfoSidebar
                  destination={destination}
                  mapDestinations={regionDestinations}
                  similarDestinations={similarDestinations}
                />
              </div>

              <DestinationHighlights destination={destination} />

              <div id="nearby" className="scroll-mt-[calc(var(--ns-header-offset)+70px)]">
<NearbyPlacesSection
                postType="destination"
                slug={destination.slug}
                currentPlaceKey={destination.slug}
                coordinates={destination.coordinates}
                title="مکان‌های دیدنی نزدیک به این مقصد"
                subtitle="جاذبه‌ها و مکان‌های نزدیک به این مقصد"
              />
</div>

              <DestinationPolicies destination={destination} />

              {hasCoords && (
                <section id="weather">
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div className="min-w-0">
                      <h2 className="ns-section-title !mb-1">وضعیت آب و هوا</h2>
                      <p className="text-xs md:text-sm text-text-muted">
                        آب و هوای فعلی {destination.city_name || destination.city}
                      </p>
                    </div>
                  </div>
                  <WeatherWidget
                    lat={destination.coordinates.lat}
                    lng={destination.coordinates.lng}
                    cityName={destination.city_name || destination.city}
                    showForecast
                  />
                </section>
              )}
            </div>

            <RelatedTours destination={destination} tours={relatedTours} />

            {similarDestinations.length > 0 && (
              <SimilarDestinations destinations={similarDestinations} />
            )}
          </div>

          <aside className="hidden lg:block lg:sticky lg:top-[150px] lg:max-h-[calc(100vh-174px)] lg:overflow-y-auto scrollbar-hide">
            <DestinationInfoSidebar
              destination={destination}
              mapDestinations={regionDestinations}
              similarDestinations={similarDestinations}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}