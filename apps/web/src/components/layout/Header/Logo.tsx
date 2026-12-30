import Link from "next/link";
import Image from "next/image";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  // ✅ پروپ جدید: کنترل لینک داخلی
  link?: boolean;
  name?: string;
  nameEn?: string;
}

export default function Logo({ size = "md", link = true, name = "سفر بعدی ایرانیان", nameEn = "Next Safar Iranian" }: LogoProps) {
  const sizes = {
    sm: { height: 38, width: 140 },
    md: { height: 48, width: 160 },
    lg: { height: 56, width: 200 },
  };

  const s = sizes[size];

  const content = (
    <>
      <Image
        src="/images/logo.png"
        alt="نکست سفر"
        width={s.height}
        height={s.height}
        priority
        className="object-contain transition-all"
        style={{ maxHeight: `${s.height}px` }}
      />
      <div className="flex flex-col leading-tight hidden sm:flex gap-1">
        <span className="text-lg font-bold text-text-strong group-hover:text-primary-600 transition-colors">
          {name}
        </span>
        <span className="text-xs text-text-muted">{nameEn}</span>
      </div>
    </>
  );

  // ✅ اگر link=true (پیش‌فرض)، داخل Link قرار می‌دهد
  if (link) {
    return (
      <Link
        href="/"
        className="flex items-center gap-3 group"
        aria-label="نکست سفر - صفحه اصلی"
      >
        {content}
      </Link>
    );
  }

  // ✅ اگر link=false، فقط محتوای بصری را برمی‌گرداند (بدون <a>)
  return (
    <div className="flex items-center gap-3">
      {content}
    </div>
  );
}