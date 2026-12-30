// src/components/shared/hero/CategoryHero.tsx
import DesktopHeroImage from "./DesktopHeroImage";

interface CategoryHeroProps {
  /** مسیر تصویر بنر */
  image: string;
  /** متن alt برای SEO/دسترس‌پذیری */
  alt: string;
  /** عنوان مخفی برای SEO (screen-reader) */
  srTitle: string;
}

/**
 * بنر ثابت دسته‌بندی
 * - دسکتاپ: تصویر تمام‌عرض با ارتفاع قفل‌شده به نسبت بنر (بدون CLS)
 * - موبایل: ظرف display:none است ⇒ هیچ تصویری دانلود نمی‌شود
 */
export default function CategoryHero({ image, alt, srTitle }: CategoryHeroProps) {
  return (
    <section className="pt-6 md:pt-0">
      <h1 className="sr-only">{srTitle}</h1>

      <div className="ns-container">
        <div className="relative hidden md:block w-full aspect-[2167/725]">
          <DesktopHeroImage src={image} alt={alt} />
        </div>
      </div>
    </section>
  );
}
