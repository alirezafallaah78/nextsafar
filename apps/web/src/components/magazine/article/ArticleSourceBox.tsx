import { Quote, ExternalLink } from "lucide-react";
export default function ArticleSourceBox({ name, url, originalPubDate }: { name?: string | null; url?: string | null; originalPubDate?: string | null }) {
  if (!name && !url) return null;
  return (
    <aside className="rounded-xl border border-border bg-bg-sec/60 p-4 md:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-lightest"><Quote className="h-4 w-4 text-primary" /></span>
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-xs font-extrabold text-text-strong">منبع این خبر</p>
          <p className="text-[11px] leading-6 text-text-muted md:text-xs">
            این خبر از{name ? ` «${name}»` : " یک منبع معتبر"} بازنویسی شده است.
            {originalPubDate && ` تاریخ انتشار در منبع: ${originalPubDate}.`}
          </p>
          {url && (
            <a href={url} target="_blank" rel="nofollow noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-primary transition hover:text-primary-dark md:text-xs">
              مشاهده خبر اصلی <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}
