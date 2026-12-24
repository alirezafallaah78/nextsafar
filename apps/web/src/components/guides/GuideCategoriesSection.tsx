import CascadingCategoryExplorer, {
  type CategoryLevel2,
  type CategoryLevel3,
} from "@/components/shared/categories/CascadingCategoryExplorer";

export interface Country { id: number; name: string; slug: string; image: string }
export interface City { id: number; countryId: number; name: string; slug: string; image: string; count: number }

export interface GuideCategoriesSectionProps {
  title?: string;
  subtitle?: string;
  countries: Country[];
  cities: City[];
  initialCountryId?: number;
  videoSrc?: string | string[];
  videoPoster?: string;
  basePath?: string;
  className?: string;
  citiesOnly?: boolean;
}

/**
 * دسته‌بندی راهنمای سفر — دقیقاً مشابه هتل/مقصد (کشور ← شهر)
 * لینک شهرها: /magazine/guide/{country}/{city}
 */
export default function GuideCategoriesSection({
  title = "دسته‌بندی راهنمای سفر",
  subtitle = "کشور و شهر مورد نظر خود را انتخاب کنید",
  countries,
  cities,
  initialCountryId,
  videoSrc,
  videoPoster,
  basePath = "/magazine/guide",
  className = "",
  citiesOnly = false,
}: GuideCategoriesSectionProps) {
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
      level2Label="کشور"
      level3Label="شهر"
      className={className}
      citiesOnly={citiesOnly}
    />
  );
}
