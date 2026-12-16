import type { ReactNode } from "react";

interface LessonSectionProps {
  index: number;
  title: string;
  description?: string;
  children: ReactNode;
}

export function LessonSection({
  index,
  title,
  description,
  children,
}: LessonSectionProps) {
  return (
    <section className="lesson-section-card">
      <div className="mb-4 flex items-start gap-3">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-sm font-semibold text-[#2563EB]">
          {index}
        </span>
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm text-[#64748B]">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="text-[#0F172A]">{children}</div>
    </section>
  );
}
