import type { VisaBookingRow } from "@/types/visa";

const CUR: Record<string, string> = { USD: "دلار", EUR: "یورو", TRY: "لیر", AED: "درهم", GBP: "پوند", CAD: "دلار کانادا", AUD: "دلار استرالیا", CNY: "یوان", JPY: "ین", IRR: "ریال", IRT: "تومان" };
const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n));

export default function VisaPriceTable({ rows }: { rows: VisaBookingRow[] }) {
  if (!rows.length) return null;
  return (
    <section>
      <h2 className="mb-4 text-lg font-extrabold text-text-strong md:text-xl">قیمت انواع ویزا</h2>
      <div className="overflow-x-auto rounded-lg border border-border/70 bg-white shadow-sm">
        <table className="w-full text-right text-[15px]">
          <thead>
            <tr className="border-b border-border bg-bg-sec text-[13px] text-text-muted">
              <th className="px-5 py-3.5 font-bold">نوع ویزا</th>
              <th className="px-5 py-3.5 font-bold">مدت</th>
              <th className="px-5 py-3.5 font-bold">اشخاص</th>
              <th className="px-5 py-3.5 font-bold">قیمت (هر نفر)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-border/50 last:border-0">
                <td className="px-5 py-4 font-bold text-text-strong">{r.type || "ویزا"}</td>
                <td className="px-5 py-4 text-[14px] text-text-muted">{r.duration || "—"}</td>
                <td className="px-5 py-4 text-[14px] text-text-muted">{r.person || "—"}</td>
                <td className="px-5 py-4 text-[16px] font-black tabular-nums text-visa">{r.price > 0 ? `${fa(r.price)} ${CUR[(r.currency || "").toUpperCase()] || r.currency}` : "استعلامی"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
