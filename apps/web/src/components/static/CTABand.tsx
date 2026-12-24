import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface CTABandProps {
  title: string;
  text: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
}

export default function CTABand({ title, text, primary, secondary }: CTABandProps) {
  return (
    <section className="ns-container pb-12">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-primary to-primary-dark p-6 md:p-10 text-white">
        <div className="absolute top-0 end-0 w-40 h-40 bg-white/10 rounded-full -translate-y-20 translate-x-20" />
        <div className="relative flex flex-col md:flex-row md:items-center gap-5 justify-between">
          <div className="max-w-xl">
            <h2 className="text-lg md:text-2xl font-extrabold mb-2 !text-white">{title}</h2>
            <p className="text-sm text-white/85 leading-7">{text}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              href={primary.href}
              className="ns-btn bg-white !text-primary-dark hover:bg-primary-lightest font-bold"
            >
              {primary.label}
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            </Link>
            {secondary && (
              <Link
                href={secondary.href}
                className="ns-btn border border-white/40 !text-white hover:bg-white/10"
              >
                {secondary.label}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}