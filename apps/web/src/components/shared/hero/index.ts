// src/components/shared/hero/index.ts
export { default as CategoryHero } from "./CategoryHero";
export { default as CategoryHeroInfo } from "./CategoryHeroInfo";
export type { CategoryFeature } from "./CategoryHeroInfo";

// Presets آماده
export {
  HOTEL_FEATURES,
  HOTEL_HERO_INFO_PROPS,
  DESTINATION_FEATURES,
  DESTINATION_HERO_INFO_PROPS,
  RESTAURANT_FEATURES,
  RESTAURANT_HERO_INFO_PROPS,
  GUIDE_FEATURES,
  GUIDE_HERO_INFO_PROPS,
  VISA_FEATURES,
  VISA_HERO_INFO_PROPS,
  AIRPORT_FEATURES,
  AIRPORT_HERO_INFO_PROPS,
  CATEGORY_HERO_IMAGES,
  getCountryHeroInfoProps,
  getCityHeroInfoProps,
  getDestinationCountryHeroInfoProps,
  getDestinationCityHeroInfoProps,

  getGuideCountryHeroInfoProps,
  getGuideCityHeroInfoProps,
  getCategorySubtitle,
} from "./presets";