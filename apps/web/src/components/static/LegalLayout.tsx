import Link from "next/link";
import { CalendarClock, ListTree } from "lucide-react";
import type { LegalDoc } from "@/data/static/types";
import Prose from "./Prose";

export default function LegalLayout({ doc }: { doc: LegalDoc }) {
  return (
    <div className="ns-container pb-12">
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        {/* ═══ فهرست چسبان ═══ */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 ns-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <ListTree className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-extrabold text-text-strong">فهرست مطالب</h2>
            </div>
            <ol className="space-y-1.5">
              {doc.sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="flex items-start gap-2 text-xs text-text-muted hover:text-primary transition-colors leading-6"
                  >
                    <span className="text-primary font-bold shrink-0">{i + 1}.</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </aside>

        {/* ═══ متن ═══ */}
        <article className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-text-muted mb-4">
            <CalendarClock className="w-4 h-4 text-primary" />
            آخرین به‌روزرسانی: {doc.updated}
          </div>

          <p className="text-sm text-text leading-8 mb-8">{doc.intro}</p>

          <div className="space-y-8">
            {doc.sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-28">
                <h2 className="ns-section-title">
                  {i + 1}. {s.title}
                </h2>
                <Prose blocks={s.blocks} />
              </section>
            ))}
          </div>

          <div className="mt-10 rounded-lg border border-border bg-bg-sec p-4 text-xs text-text-muted leading-6">
            پرسشی درباره این سند دارید؟ از طریق{" "}
            <Link href="/contact-us" className="text-primary font-bold hover:text-primary-dark">
              صفحه تماس با ما
            </Link>{" "}
            با تیم حقوقی سفر بعدی در ارتباط باشید.
          </div>
        </article>
      </div>
    </div>
  );
}