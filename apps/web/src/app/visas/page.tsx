import type { Metadata } from "next";
import { Suspense } from "react";
import VisasPage from "@/components/visas/VisasPage";
import { CategoryHero, CategoryHeroInfo, VISA_HERO_INFO_PROPS, CATEGORY_HERO_IMAGES } from "@/components/shared/hero";
import { ListingSkeleton } from "@/components/shared/listing";
import { getWpVisas, getVisaCategories } from "@/lib/api/visas-wp";
import type { VisasData } from "@/types/visa";

export const metadata: Metadata = {
  title: "راهنمای جامع ویزای کشورهای مختلف | سفر بعدی ایرانیان",
  description: "اطلاعات کامل انواع ویزا، مدارک مورد نیاز، قیمت و زمان صدور ویزای کشورهای مختلف",
  openGraph: { title: "راهنمای جامع ویزا | سفر بعدی ایرانیان", description: "اطلاعات کامل ویزای کشورهای مختلف", images: [CATEGORY_HERO_IMAGES.visas] },
};

export default async function VisasRoute() {
  const [visas, categories] = await Promise.all([getWpVisas(), getVisaCategories()]);
  const data: VisasData = { visas, categories };
  return (
    <>
      <CategoryHero image={CATEGORY_HERO_IMAGES.visas} alt="ویزای کشورهای مختلف" srTitle="راهنمای جامع ویزای کشورهای مختلف - سفر بعدی ایرانیان" />
      <CategoryHeroInfo {...VISA_HERO_INFO_PROPS} />
      <Suspense fallback={<ListingSkeleton />}>
        <VisasPage data={data} />
      </Suspense>
    </>
  );
}
