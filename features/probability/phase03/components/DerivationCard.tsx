"use client";

import "katex/dist/katex.min.css";
import { BlockMath } from "react-katex";
import type { Phase03Derivation } from "../types";
import { RichText } from "../../phase02/components/RichText";

interface DerivationCardProps {
  derivation: Phase03Derivation;
  index: number;
}

/** 逐步推导卡片：每一步先说明做了什么，再给出居中公式 */
export function DerivationCard({ derivation, index }: DerivationCardProps) {
  return (
    <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <h3 className="text-base font-semibold text-[#0F172A]">
        推导 {index}：<RichText text={derivation.title} />
      </h3>
      {derivation.intro ? (
        <p className="text-sm leading-7 text-[#475569]">
          <RichText text={derivation.intro} />
        </p>
      ) : null}

      <ol className="space-y-3">
        {derivation.steps.map((step, stepIndex) => (
          <li key={stepIndex} className="flex gap-3">
            <span className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/10 text-xs font-semibold text-[#2563EB]">
              {stepIndex + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm leading-7 text-[#334155]">
                <RichText text={step.text} />
              </p>
              {step.tex && step.tex.length > 0 ? (
                <div className="lesson-formula-scroll rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-center">
                  {step.tex.map((line, lineIndex) => (
                    <BlockMath key={lineIndex} math={line} />
                  ))}
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      <p className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-sm font-medium leading-7 text-[#166534]">
        <RichText text={derivation.conclusion} />
      </p>
    </div>
  );
}
