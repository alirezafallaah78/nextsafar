"use client";

import { Clock, FileText } from "lucide-react";
import type { Hotel } from "@/types/hotel";
import { faDigits } from "@/lib/api/hotels";

const POLICY_LABELS: Array<[string, string]> = [
  ["instructions", "قوانین هتل"],
  ["special_instructions", "دستورالعمل ویژه"],
  ["know_before", "قبل از سفر بدانید"],
  ["mandatory_fees", "هزینه‌های اجباری"],
  ["optional_fees", "هزینه‌های اختیاری"],
  ["checkin_instructions", "توضیحات ورود"],
  ["checkout_instructions", "توضیحات خروج"],
  ["expenses", "هزینه‌ها"],
  ["age_restriction", "محدودیت سنی"],
  ["pet_policy", "قوانین حیوانات خانگی"],
  ["pets_rules", "قوانین حیوانات خانگی"],
];

export default function HotelPolicies({ hotel }: { hotel?: Hotel }) {
  const checkin = hotel?.checkin || "";
  const checkout = hotel?.checkout || "";

  const policyTexts = POLICY_LABELS
    .map(([key, label]) => ({ label, text: hotel?.policies?.[key]?.trim() }))
    .filter((p): p is { label: string; text: string } => Boolean(p.text));

  if (!checkin && !checkout && policyTexts.length === 0) return null;

  return (
    <section id="policies">
      <div className="flex items-center justify-between gap-3 mb-5 md:mb-6">
        <div className="min-w-0">
          <h2 className="ns-section-title !mb-1">قوانین هتل</h2>
          <p className="text-xs md:text-sm text-text-muted">قوانین ورود، خروج و اقامت در این هتل</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(checkin || checkout) && (
          <div className="p-5 md:p-6 rounded-[10px] md:rounded-lg border border-border bg-white hover:border-primary-light hover:shadow-card-hover transition-all duration-500 ease-out space-y-3">
            <div className="flex items-center gap-2 pb-3 border-b border-border/60">
              <Clock className="w-5 h-5 text-primary" />
              <span className="text-sm md:text-base font-extrabold text-text-strong">ساعات ورود و خروج</span>
            </div>
            {checkin && (
              <div className="flex justify-between text-xs md:text-sm">
                <span className="text-text-muted">ورود از</span>
                <span className="font-bold text-text-strong" dir="ltr">{faDigits(checkin)}</span>
              </div>
            )}
            {checkout && (
              <div className="flex justify-between text-xs md:text-sm">
                <span className="text-text-muted">خروج تا</span>
                <span className="font-bold text-text-strong" dir="ltr">{faDigits(checkout)}</span>
              </div>
            )}
          </div>
        )}

        {policyTexts.length > 0 && (
          <div className="p-5 md:p-6 rounded-[10px] md:rounded-lg border border-border bg-white hover:border-primary-light hover:shadow-card-hover transition-all duration-500 ease-out space-y-3">
            {policyTexts.map((p) => (
              <div key={p.label} className="flex items-start gap-2 text-xs md:text-sm text-text">
                <FileText className="w-4 h-4 md:w-5 md:h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-text-strong">{p.label}: </span>
                  <span className="whitespace-pre-line leading-6">{p.text}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}