"use client";

import Link from "next/link";
import Image from "next/image";
import { BookOpen, ArrowLeft, CalendarDays } from "lucide-react";

export interface PostCardProps {
  slug: string;
  title: string;
  excerpt: string;
  image: string | null;
  category: string;
  readTime?: string;
  /** تاریخ فارسی‌شده (اختیاری) */
  date?: string;
  href?: string;
  /** عرض کارت در ظرف والد — پیش‌فرض: کاروسل (۲۸۰px موبایل / auto دسکتاپ) */
  className?: string;
}

/**
 * کارت مقاله/راهنما — قاب‌دار، تصویر بالا، عنوان/چکیده، متای تاریخ + زمان مطالعه
 * در گرید ارتفاع کارت‌ها یکدست است (flex-col + mt-auto).
 */
export default function PostCard({
  slug,
  title,
  excerpt,
  image,
  category,
  readTime,
  date,
  href,
  className = "w-[280px] md:w-auto",
}: PostCardProps) {
  const finalHref = href || `/magazine/guide/${slug}`;

  return (
    <Link
      href={finalHref}
      className={`group flex flex-col rounded-xl border border-border bg-white overflow-hidden shadow-sm hover:shadow-card-hover hover:-translate-y-1 hover:border-primary/40 transition-all duration-300 flex-shrink-0 snap-start cursor-pointer ${className}`}
    >
      {/* ═══ تصویر ═══ */}
      <div className="relative aspect-[16/10] bg-bg-sec overflow-hidden">
        {image ? (
          <Image
            src={image}
            alt={title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary-lightest via-bg-sec to-primary-light">
            <BookOpen className="w-10 h-10 text-primary/30" />
          </div>
        )}
        {category && (
          <span className="absolute top-2.5 start-2.5 px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-sm text-white text-[10px] font-bold z-10">
            {category}
          </span>
        )}
      </div>

      {/* ═══ محتوا ═══ */}
      <div className="flex flex-col flex-1 p-4 gap-2">
        <h3 className="font-extrabold text-[15px] leading-7 line-clamp-2 group-hover:text-primary transition-colors">
          {title}
        </h3>
        <p className="text-xs text-text-muted leading-6 line-clamp-2">{excerpt}</p>

        <div className="flex items-center justify-between mt-auto pt-3 border-t border-divider">
          <div className="flex items-center gap-3 text-[11px] text-text-muted">
            {date && (
              <span className="flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5" />
                {date}
              </span>
            )}
            {readTime && (
              <span className="flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                {readTime}
              </span>
            )}
          </div>
          <ArrowLeft className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 group-hover:-translate-x-1 transition-all" />
        </div>
      </div>
    </Link>
  );
}
