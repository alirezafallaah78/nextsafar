import Link from "next/link";
import { Check } from "lucide-react";
const fa = (n: number) => new Intl.NumberFormat("fa-IR", { useGrouping: false }).format(n);
const STEPS = [{ n: 1, t: "اطلاعات مسافران", p: "" }, { n: 2, t: "بارگذاری مدارک", p: "/documents" }, { n: 3, t: "تأیید و ثبت", p: "/review" }];

export default function VisaSteps({ slug, current }: { slug: string; current: 1 | 2 | 3 }) {
  return (
    <ol className="mb-6 flex flex-wrap items-center gap-2 rounded-lg border border-border/60 bg-gradient-to-l from-primary/5 via-bg-sec/50 to-bg-sec/80 p-3">
      {STEPS.map((s, i) => {
        const done = s.n < current, active = s.n === current;
        const inner = (
          <span className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-[12px] font-bold transition ${active ? "bg-visa text-white shadow-sm" : done ? "text-visa" : "text-text-subtle"}`}>
            <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${active ? "bg-white/25" : done ? "bg-visa/15" : "bg-border/60"}`}>
              {done ? <Check className="h-3 w-3" /> : fa(s.n)}
            </span>
            {s.t}
          </span>
        );
        return (
          <li key={s.n} className="flex items-center gap-2">
            {done ? <Link href={`/visas/${slug}/book${s.p}`}>{inner}</Link> : inner}
            {i < STEPS.length - 1 && <span className="h-px w-4 bg-border" />}
          </li>
        );
      })}
    </ol>
  );
}
