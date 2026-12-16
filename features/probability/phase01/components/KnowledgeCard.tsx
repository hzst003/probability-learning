import type { Phase01Concept } from "../types";

interface KnowledgeCardProps {
  concepts: Phase01Concept[];
}

export function KnowledgeCard({ concepts }: KnowledgeCardProps) {
  return (
    <div className="space-y-3">
      {concepts.map((concept) => (
        <div
          key={concept.title}
          className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
        >
          <h3 className="text-base font-semibold text-[#0F172A]">
            {concept.title}
          </h3>
          <p className="mt-2 text-sm leading-7 text-[#475569]">{concept.body}</p>
        </div>
      ))}
    </div>
  );
}
