import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  index: number;
  title: string;
  children: ReactNode;
}

export function Section({ id, index, title, children }: SectionProps) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex items-start gap-3">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-sm font-semibold text-[#2563EB]">
          {index}
        </span>
        <h2 className="text-lg font-semibold text-[#0F172A]">{title}</h2>
      </div>
      <div className="space-y-3 text-[15px] leading-7 text-[#334155]">
        {children}
      </div>
    </section>
  );
}
