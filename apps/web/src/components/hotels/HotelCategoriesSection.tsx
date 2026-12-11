import CascadingCategoryExplorer, {
  type CategoryLevel2,
  type CategoryLevel3,
} from "@/components/shared/categories/CascadingCategoryExplorer";

export interface Country { id: number; name: string; slug: string; image: string }
export interface City { id: number; countryId: number; name: string; slug: string; image: string; count: number }

export interface HotelCategoriesSectionProps {
  title?: string;
  subtitle?: string;
  countries: Country[];
  cities: City[];
  initialCountryId?: number;
  videoSrc: string | string[];
  videoPoster?: string;
  basePath?: string;
  basePathByLevel?: { country?: string; city?: string };
  className?: string;
  citiesOnly?: boolean;
}

export default function HotelCategoriesSection({
  title = "دسته‌بندی هتل‌ها",
  subtitle = "کشور و شهر مورد نظر خود را انتخاب کنید",
  countries,
  cities,
  initialCountryId,
  videoSrc,
  videoPoster,
  basePath = "/hotels",
  basePathByLevel,
  className = "",
  citiesOnly = false,
}: HotelCategoriesSectionProps) {
  const normalizedCountries: CategoryLevel2[] = countries.map((c) => ({
    id: c.id, parent_id: 0, name: c.name, slug: c.slug, image: c.image,
  }));
  const normalizedCities: CategoryLevel3[] = cities.map((c) => ({
    id: c.id, parent_id: c.countryId, name: c.name, slug: c.slug, image: c.image, count: c.count,
  }));

  return (
    <CascadingCategoryExplorer
      title={title}
      subtitle={subtitle}
      subLevels={normalizedCountries}
      subSubLevels={normalizedCities}
      initialLevel2Id={initialCountryId}
      videoSrc={videoSrc}
      videoPoster={videoPoster}
      basePath={basePath}
      basePathByLevel={basePathByLevel ? { level2: basePathByLevel.country, level3: basePathByLevel.city } : undefined}
      level2Label="کشور"
      level3Label="شهر"
      className={className}
      citiesOnly={citiesOnly}
    />
  );
}