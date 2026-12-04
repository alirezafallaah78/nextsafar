import type { LegalBlock } from "@/data/static/types";
import { Info } from "lucide-react";

export default function Prose({ blocks }: { blocks: LegalBlock[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((b, i) => {
        if (b.type === "p") {
          return (
            <p key={i} className="text-sm text-text leading-8">
              {b.text}
            </p>
          );
        }
        if (b.type === "list") {
          return (
            <ul key={i} className="space-y-2 ps-1">
              {b.items.map((item, j) => (
                <li key={j} className="flex items-start gap-2.5 text-sm text-text leading-7">
                  <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <div
            key={i}
            className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary-lightest/40 p-3.5"
          >
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="text-xs text-text leading-6">{b.text}</p>
          </div>
        );
      })}
    </div>
  );
}