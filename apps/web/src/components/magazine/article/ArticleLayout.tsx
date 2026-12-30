import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock, RefreshCw, UserRound } from "lucide-react";
import BreadcrumbNav, { type BreadcrumbItem } from "@/components/shared/common/BreadcrumbNav";
import DetailActions from "@/components/shared/DetailActions";
import ArticleProgressBar from "./ArticleProgressBar";
import ArticleProse from "./ArticleProse";
import ArticleToc from "./ArticleToc";
import { prepareArticleHtml, faFullDate } from "@/lib/article";

interface Props {
  breadcrumb: BreadcrumbItem[];
  categoryLabel?: string | null; categoryHref?: string | null;
  title: string;
  /** خلاصه از هدر حذف شده؛ prop فقط برای سازگاری صفحاتی که پاس می‌دهند باقی مانده (رندر نمی‌شود) */
  excerpt?: string | null;
  image?: string | null; imageCredit?: string | null;
  date?: string | null; modified?: string | null; readTime?: string | null;
  authorName?: string | null;
  html: string; shareUrl: string;
  /** منبع علاقه‌مندی — راهنما: travelguide / خبر: travelnews (هماهنگ با صفحه علاقه‌مندی‌ها) */
  favoriteSource: string;
  favoriteId: number | string;
  /** سایدبار سفارشی ستون راست (مثل «منبع خبر») — اگر پاس شود جای فهرست مطالب را می‌گیرد؛ عرض همان 260px */
  sidebar?: ReactNode;
  afterBody?: ReactNode; related?: ReactNode;
}

export default function ArticleLayout({
  breadcrumb, categoryLabel, categoryHref, title, image, imageCredit,
  date, modified, readTime, authorName, html, shareUrl, favoriteSource, favoriteId,
  sidebar, afterBody, related,
}: Props) {
  const prepared = prepareArticleHtml(html);
  const showToc = prepared.headings.length >= 3;
  const showUpdated = !!modified && !!date && modified.slice(0, 10) !== date.slice(0, 10);
  /* سایدبار سفارشی اولویت دارد؛ وگرنه فهرست مطالب (وقتی مقاله ≥3 تیتر دارد) */
  const sideContent = sidebar ?? (showToc ? <ArticleToc headings={prepared.headings} /> : null);
  /* لینک نسبی برای علاقه‌مندی‌ها — مثل صفحات هتل/مقصد (در dev به دامنه production نپرد) */
  const favUrl = shareUrl.startsWith("http") ? new URL(shareUrl).pathname : shareUrl;
  const chip = "mb-3 inline-block rounded-lg bg-primary-lightest px-2.5 py-1 text-[11px] font-bold text-primary-dark transition hover:bg-primary hover:text-white";
  return (
    <>
      <ArticleProgressBar targetId="article-body" />
      <div className="ns-container pb-12 pt-5 md:pt-8">
        <BreadcrumbNav items={breadcrumb} />

        <article>
          {/* ═══ هدر تمام‌عرض: دسته، تیتر، اطلاعات + اکشن‌ها، لاین افقی ═══ */}
          <header>
            {categoryLabel && (categoryHref
              ? <Link href={categoryHref} className={chip}>{categoryLabel}</Link>
              : <span className={chip}>{categoryLabel}</span>)}
            <h1 className="text-xl font-extrabold leading-9 text-text-strong md:text-3xl md:leading-[3rem]">{title}</h1>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-divider pb-4">
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-muted md:text-xs">
                {date && <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-primary" />{faFullDate(date)}</span>}
                {showUpdated && <span className="flex items-center gap-1"><RefreshCw className="h-3.5 w-3.5 text-tour" />بروزرسانی {faFullDate(modified)}</span>}
                {readTime && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-primary" />مطالعه {readTime}</span>}
                {authorName && <span className="flex items-center gap-1"><UserRound className="h-3.5 w-3.5 text-primary" />{authorName}</span>}
              </div>
              <DetailActions
                className="shrink-0"
                source={favoriteSource}
                id={favoriteId}
                title={title}
                image={image}
                url={favUrl}
                shareUrl={shareUrl}
              />
            </div>
          </header>

          {/* ═══ زیر لاین: ترک اول گرید در RTL = سمت راست (سایدبار) / ترک دوم = چپ (تصویر شاخص + متن) ═══ */}
          <div className={sideContent
            ? "mt-6 grid gap-6 md:mt-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8"
            : "mt-6 md:mt-8"}>
            {sideContent && (
              <aside className="lg:sticky lg:top-[calc(var(--ns-header-offset)+1rem)] lg:self-start">
                {sideContent}
              </aside>
            )}

            <div id="article-body" className="min-w-0">
              {image && (
                <figure className="mb-6 md:mb-8">
                  <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-border bg-bg-sec">
                    <Image
                      src={image}
                      alt={title}
                      fill
                      priority
                      sizes="(max-width: 1023px) 100vw, (max-width: 1440px) calc(100vw - 320px), 1100px"
                      className="object-cover"
                    />
                  </div>
                  {imageCredit && <figcaption className="mt-2 text-[11px] text-text-subtle">📷 عکس: {imageCredit}</figcaption>}
                </figure>
              )}

              <ArticleProse html={prepared.html} />

              {/* ═══ اکشن‌های پایان مطلب — همان کامپوننت صفحات هتل/مقصد ═══ */}
              <div className="mt-10 flex flex-col items-start justify-between gap-3 rounded-xl border border-border bg-gradient-to-l from-primary-lightest/60 via-white to-bg-sec p-4 sm:flex-row sm:items-center md:p-5">
                <p className="text-xs font-bold leading-6 text-text-strong md:text-sm">
                  این مطلب مفید بود؟ ذخیره‌اش کن یا برای همسفرهایت بفرست.
                </p>
                <DetailActions
                  className="shrink-0"
                  source={favoriteSource}
                  id={favoriteId}
                  title={title}
                  image={image}
                  url={favUrl}
                  shareUrl={shareUrl}
                />
              </div>

              {afterBody}
            </div>
          </div>
        </article>

        {related && <div className="mt-12">{related}</div>}
      </div>
    </>
  );
}
