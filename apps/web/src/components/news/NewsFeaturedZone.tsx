import Link from "next/link";
import Image from "next/image";
import { Flame, Newspaper, CalendarDays, Clock } from "lucide-react";
import { faNewsDate } from "@/lib/news";
import type { NewsPost } from "@/lib/news";

/** خبر ویژه بزرگ + ستون تیترهای داغ — DNA دیزاین سایت */
export default function NewsFeaturedZone({ posts }: { posts: NewsPost[] }) {
  const [main, ...rest] = posts;
  if (!main) return null;
  const side = rest.slice(0, 4);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5">
      {/* ═══ خبر ویژه — موبایل 4/3 تا محتوا سرریز نکند ═══ */}
      <Link
        href={`/magazine/news/${main.slug}`}
        className="group relative lg:col-span-2 overflow-hidden rounded-xl border border-border bg-white aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[360px] hover:shadow-card-hover transition-all"
      >
        {main.image ? (
          <Image
            src={main.image}
            alt={main.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 66vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/60 to-primary-dark/50" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 md:p-6 z-10">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {main.category && (
              <span className="px-2 py-1 rounded-lg bg-primary text-white text-[10px] font-bold">{main.category.name}</span>
            )}
            <span className="px-2 py-1 rounded-lg bg-white/15 backdrop-blur-sm border border-white/20 text-white text-[10px] font-bold">
              خبر ویژه
            </span>
          </div>
          <h2 className="text-white text-base md:text-2xl font-extrabold leading-7 md:leading-9 line-clamp-2">
            {main.title}
          </h2>
          {main.excerpt && (
            <p className="hidden sm:block text-white/75 text-[11px] md:text-sm leading-5 md:leading-6 mt-1.5 md:mt-2 line-clamp-2">
              {main.excerpt}
            </p>
          )}
          <div className="mt-2 md:mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/60">
            {main.date && (
              <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" />{faNewsDate(main.date)}</span>
            )}
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />مطالعه {main.readTime}</span>
          </div>
        </div>
      </Link>

      {/* ═══ تیترهای داغ ═══ */}
      <div className="rounded-xl border border-border bg-white p-4 flex flex-col">
        <div className="flex items-center gap-2 pb-3 border-b border-divider">
          <span className="w-8 h-8 rounded-lg bg-tour/10 flex items-center justify-center">
            <Flame className="w-4 h-4 text-tour" />
          </span>
          <h2 className="text-sm font-extrabold text-text-strong">تیترهای داغ</h2>
        </div>
        <div className="flex flex-col divide-y divide-divider flex-1">
          {side.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8">
              <Newspaper className="w-8 h-8 text-text-muted/30" />
            </div>
          ) : (
            side.map((n) => (
              <Link key={n.id} href={`/magazine/news/${n.slug}`} className="flex items-center gap-3 py-3 group">
                <div className="relative w-20 h-16 rounded-md overflow-hidden shrink-0 bg-bg-sec">
                  {n.image ? (
                    <Image src={n.image} alt={n.title} fill sizes="96px" className="object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Newspaper className="w-5 h-5 text-text-muted/40" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xs md:text-sm font-bold leading-6 line-clamp-2 group-hover:text-primary transition">
                    {n.title}
                  </h3>
                  <p className="text-[10px] text-text-muted mt-1">
                    {[n.category?.name, n.date ? faNewsDate(n.date) : ""].filter(Boolean).join(" • ")}
                  </p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
