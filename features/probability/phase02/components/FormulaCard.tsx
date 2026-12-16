"use client";

import "katex/dist/katex.min.css";
import { BlockMath, InlineMath } from "react-katex";
import type { Phase02Formula } from "../types";
import { RichText } from "./RichText";

interface FormulaCardProps {
  formula: Phase02Formula;
  index: number;
}

export function FormulaCard({ formula, index }: FormulaCardProps) {
  return (
    <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <h3 className="text-base font-semibold text-[#0F172A]">
        公式 {index}：{formula.title}
      </h3>

      <div className="lesson-formula-scroll rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-center">
        <BlockMath math={formula.latex} />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-[#0F172A]">符号含义</p>
        <ul className="space-y-2 rounded-xl bg-[#F8FAFC] p-3 text-sm">
          {formula.symbols.map((item, symbolIndex) => (
            <li
              key={symbolIndex}
              className="grid grid-cols-[minmax(3rem,max-content)_1fr] items-baseline gap-x-3"
            >
              <span className="max-w-[9rem] overflow-x-auto font-medium text-[#2563EB]">
                <InlineMath math={item.symbol} />
              </span>
              <span className="text-[#475569]">
                <RichText text={`表示${item.meaning}`} />
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-[#0F172A]">代入具体数字</p>
        <div className="lesson-formula-scroll rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-center">
          {formula.substitution.map((line, lineIndex) => (
            <BlockMath key={lineIndex} math={line} />
          ))}
        </div>
      </div>

      <p className="text-sm leading-7 text-[#475569]">
        <RichText text={formula.explanation} />
      </p>
    </div>
  );
}
