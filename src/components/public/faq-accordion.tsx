import * as React from "react";
import { IconArrowDownRight } from "@tabler/icons-react";

export interface FaqItem {
  question: string;
  answer: string;
}

export function FaqAccordion({
  items,
  defaultOpenFirst = false,
}: {
  items: readonly FaqItem[];
  defaultOpenFirst?: boolean;
}) {
  return (
    <div className="space-y-3.5">
      {items.map((item, idx) => (
        <details
          key={item.question}
          open={defaultOpenFirst && idx === 0 ? true : undefined}
          className="faq-item group border border-transparent open:border-[#0F766E]/20"
        >
          <summary className="flex items-center justify-between gap-4 px-6 py-5 font-heading text-base font-semibold text-[#0B1220] transition-colors group-open:text-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:rounded-2xl">
            <span>{item.question}</span>
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0B1220] shadow-xs transition-all duration-200 group-open:-rotate-90 group-open:bg-[#0F766E] group-open:text-white"
            >
              <IconArrowDownRight className="h-4 w-4" />
            </span>
          </summary>
          <div className="px-6 pb-6 text-sm leading-relaxed text-[#5B6576]">
            {item.answer}
          </div>
        </details>
      ))}
    </div>
  );
}
