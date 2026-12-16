interface SummaryCardProps {
  points: string[];
}

export function SummaryCard({ points }: SummaryCardProps) {
  return (
    <ul className="space-y-3">
      {points.map((point, index) => (
        <li
          key={point}
          className="flex gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3"
        >
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#10B981]/15 text-xs font-semibold text-[#059669]">
            {index + 1}
          </span>
          <span className="text-sm leading-6 text-[#334155]">{point}</span>
        </li>
      ))}
    </ul>
  );
}
