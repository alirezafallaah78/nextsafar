import Link from "next/link";
import Image from "next/image";
import { BookOpen, CalendarDays, Clock, ArrowLeft } from "lucide-react";
import { faNewsDate } from "@/lib/news";
import type { Guide } from "@/types/guide";

/** تیتر یک راهنمای سفر + راهنماهای بیشتر — فقط محتوای راهنما، بدون اخبار */
export default function MagazineGuideSpotlight({ featured, more }: { featured: Guide; more: Guide[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-3">
      <Link href={`/magazine/guide/${featured.slug}`}
        className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-white hover:shadow-card-hover transition-all sm:aspect-[16/10] lg:col-span-2 lg:aspect-auto lg:min-h-[360px]">
        {featured.image
          ? <Image src={featured.image} alt={featured.title} fill priority sizes="(max-width:1024px) 100vw, 66vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
          : <div className="absolute inset-0 bg-gradient-to-br from-primary/60 to-primary-dark/50" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 z-10 p-4 md:p-6">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-primary px-2 py-1 text-[10px] font-bold text-white">{featured.city_name || featured.country_name || "راهنمای سفر"}</span>
            <span className="rounded-lg border border-white/20 bg-white/15 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-sm">تیتر یک راهنما</span>
          </div>
          <h3 className="line-clamp-2 text-base font-extrabold leading-7 text-white md:text-2xl md:leading-9">{featured.title}</h3>
          {featured.excerpt && <p className="mt-1.5 hidden line-clamp-2 text-[11px] leading-5 text-white/75 sm:block md:mt-2 md:text-sm md:leading-6">{featured.excerpt}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/60 md:mt-3">
            {featured.date && <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{faNewsDate(featured.date)}</span>}
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />مطالعه {featured.readTime}</span>
            <span className="inline-flex items-center gap-1 font-bold text-white">خواندن راهنما <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-1 transition-transform" /></span>
          </div>
        </div>
      </Link>

      <div className="flex flex-col rounded-xl border border-border bg-white p-4">
        <div className="flex items-center justify-between gap-2 border-b border-divider pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-lightest"><BookOpen className="h-4 w-4 text-primary" /></span>
            <h3 className="text-sm font-extrabold text-text-strong">راهنماهای بیشتر</h3>
          </div>
          <Link href="/magazine/guide" className="text-[11px] font-bold text-primary hover:text-primary-dark">همه</Link>
        </div>
        <div className="flex flex-1 flex-col divide-y divide-divider">
          {more.length === 0
            ? <div className="flex flex-1 items-center justify-center py-8"><BookOpen className="h-8 w-8 text-text-muted/30" /></div>
            : more.map((g) => (
              <Link key={g.id} href={`/magazine/guide/${g.slug}`} className="group flex items-center gap-3 py-3">
                <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-md bg-bg-sec">
                  {g.image
                    ? <Image src={g.image} alt={g.title} fill sizes="96px" className="object-cover" />
                    : <div className="absolute inset-0 flex items-center justify-center"><BookOpen className="h-5 w-5 text-text-muted/40" /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="line-clamp-2 text-xs font-bold leading-6 group-hover:text-primary transition md:text-sm">{g.title}</h4>
                  <p className="mt-1 text-[10px] text-text-muted">{[g.city_name || g.country_name, g.date ? faNewsDate(g.date) : ""].filter(Boolean).join(" • ")}</p>
                </div>
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}
