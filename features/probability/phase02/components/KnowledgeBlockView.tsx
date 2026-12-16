import { AlertTriangle, Info } from "lucide-react";
import type { Phase02KnowledgeBlock } from "../types";
import { RichText } from "./RichText";

interface KnowledgeBlockViewProps {
  block: Phase02KnowledgeBlock;
  index: number;
}

export function KnowledgeBlockView({ block, index }: KnowledgeBlockViewProps) {
  return (
    <article
      id={block.id}
      className="scroll-mt-24 space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
    >
      <h3 className="flex items-start gap-2 text-base font-semibold text-[#0F172A]">
        <span className="mt-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#2563EB] px-1.5 text-xs text-white">
          {index}
        </span>
        <span>{block.title}</span>
      </h3>

      {block.paragraphs.map((paragraph, pIndex) => (
        <p key={`p-${pIndex}`} className="text-[15px] leading-7 text-[#334155]">
          <RichText text={paragraph} />
        </p>
      ))}

      {block.terms && block.terms.length > 0 ? (
        <dl className="space-y-2 rounded-lg border border-[#E2E8F0] bg-white p-3 text-sm">
          <p className="font-medium text-[#0F172A]">术语解释</p>
          {block.terms.map((term) => (
            <div key={term.term} className="leading-6">
              <dt className="inline font-semibold text-[#2563EB]">
                <RichText text={term.term} />：
              </dt>
              <dd className="inline text-[#475569]">
                <RichText text={term.meaning} />
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {block.steps ? (
        <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3">
          <p className="mb-2 text-sm font-semibold text-[#166534]">
            <RichText text={block.steps.title} />
          </p>
          <ol className="space-y-1.5 text-sm leading-7 text-[#14532D]">
            {block.steps.lines.map((line, lineIndex) => (
              <li key={`s-${lineIndex}`} className="flex gap-2">
                <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#16A34A]/15 text-xs font-semibold text-[#15803D]">
                  {lineIndex + 1}
                </span>
                <span className="min-w-0 break-words">
                  <RichText text={line} />
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {block.tip ? (
        <div
          className={`flex gap-2 rounded-lg border p-3 text-sm leading-7 ${
            block.tip.kind === "warn"
              ? "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]"
              : "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E3A8A]"
          }`}
        >
          {block.tip.kind === "warn" ? (
            <AlertTriangle className="mt-1 h-4 w-4 shrink-0" />
          ) : (
            <Info className="mt-1 h-4 w-4 shrink-0" />
          )}
          <span>
            <RichText text={block.tip.text} />
          </span>
        </div>
      ) : null}
    </article>
  );
}

