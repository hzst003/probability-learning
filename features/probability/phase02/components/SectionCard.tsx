import type { ReactNode } from "react";

interface SectionCardProps {
  id: string;
  index: number;
  title: string;
  children: ReactNode;
}

export function SectionCard({ id, index, title, children }: SectionCardProps) {
  return (
    <section
      id={id}
      className="scroll-mt-20 rounded-2xl border border-[#E2E8F0] bg-white px-3.5 py-4 shadow-sm sm:scroll-mt-24 sm:p-6"
    >
      <div className="mb-3 flex items-start gap-2.5 sm:mb-4 sm:gap-3">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-sm font-semibold text-[#2563EB] sm:h-8 sm:w-8">
          {index}
        </span>
        <h2 className="pt-0.5 text-[17px] leading-snug font-semibold text-[#0F172A] sm:text-lg">{title}</h2>
      </div>
      <div className="space-y-4 text-[15px] leading-7 text-[#334155]">
        {children}
      </div>
    </section>
  );
}
