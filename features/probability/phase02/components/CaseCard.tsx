import type { Phase02Case } from "../types";
import { RichText } from "./RichText";

interface CaseCardProps {
  item: Phase02Case;
  index: number;
}

export function CaseCard({ item, index }: CaseCardProps) {
  return (
    <article className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-[#2563EB] px-2 py-0.5 text-xs font-medium text-white">
          案例 {index}
        </span>
        <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-xs text-[#475569]">
          {item.field}
        </span>
        <h3 className="text-base font-semibold text-[#0F172A]">{item.title}</h3>
      </div>

      <p className="text-sm leading-7 text-[#334155]">
        <RichText text={item.scenario} />
      </p>

      <ol className="space-y-1.5 rounded-lg bg-[#F8FAFC] p-3 text-sm leading-7 text-[#334155]">
        {item.steps.map((step, stepIndex) => (
          <li key={`${stepIndex}`} className="flex gap-2">
            <span className="font-semibold text-[#2563EB]">{stepIndex + 1}.</span>
            <span className="min-w-0 break-words">
              <RichText text={step} />
            </span>
          </li>
        ))}
      </ol>

      <p className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-sm font-medium leading-7 text-[#166534]">
        <RichText text={item.result} />
      </p>
    </article>
  );
}

