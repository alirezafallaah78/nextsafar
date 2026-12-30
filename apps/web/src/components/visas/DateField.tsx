"use client";
import { DatePicker } from "@/components/ui/date-picker";
import type { ISODate } from "@/lib/date";

interface Props {
  value: string; onChange: (iso: string) => void;
  min?: ISODate; max?: ISODate; placeholder?: string; error?: boolean; hint?: string;
}
export default function DateField({ value, onChange, ...rest }: Props) {
  return <DatePicker value={value || null} onChange={(v) => onChange(v ?? "")} {...rest} />;
}
