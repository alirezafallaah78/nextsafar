// src/components/shared/cards/index.ts

// ═══════════════════════════════════════════════════════════
// Base Card Shell
// ═══════════════════════════════════════════════════════════
export { default as BaseCardShell } from "./BaseCardShell";

// ═══════════════════════════════════════════════════════════
// کارت‌های هتل
// ═══════════════════════════════════════════════════════════
export { default as HotelGridCard } from "@/components/hotels/sections/HotelGridCard";
export { default as HotelListItem } from "@/components/hotels/sections/HotelListItem";

// ═══════════════════════════════════════════════════════════
// کارت‌های مقصد
// ═══════════════════════════════════════════════════════════
export { default as DestinationGridCard } from "@/components/destinations/sections/DestinationGridCard";
export { default as DestinationListItem } from "@/components/destinations/sections/DestinationListItem";

// ═══════════════════════════════════════════════════════════
// کارت‌های تور — TourCard کارت واحد تورِ منفرد
// ═══════════════════════════════════════════════════════════
export { default as TourCard } from "./TourCard";
export { TourCategoryCard, TourPackageCard } from "./TourCard";

// ═══════════════════════════════════════════════════════════
// کارت‌های محتوا
// ═══════════════════════════════════════════════════════════
export { FeaturedArticle, CompactArticle, NewsCard } from "./ArticleCard";

// ═══════════════════════════════════════════════════════════
// کارت‌های موجود قبلی
// ═══════════════════════════════════════════════════════════
export { default as StoryCard } from "./StoryCard";
export { default as VisaCard } from "./VisaCard";
export { default as CollectionCard } from "./CollectionCard";

// ═══════════════════════════════════════════════════════════
// Types & Utils
// ═══════════════════════════════════════════════════════════
export type {
  CardVariant,
  AccentColor,
  BadgeColor,
  HoverEffect,
  CardMeta,
  CardBadge,
  CardProps,
} from "./types";

export * from "./utils";