import type { Phase01WorkedExample } from "../types";

interface ExampleCardProps {
  example: Phase01WorkedExample;
}

export function ExampleCard({ example }: ExampleCardProps) {
  return (
    <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 p-4 sm:p-5">
      <h3 className="text-base font-semibold text-[#312E81]">{example.title}</h3>
      <p className="mt-2 text-sm leading-7 text-[#4338CA]">{example.setup}</p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-7 text-[#334155]">
        {example.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="mt-4 rounded-lg bg-white/80 px-3 py-2 text-sm font-medium text-[#0F172A]">
        结论：{example.conclusion}
      </p>
    </div>
  );
}
