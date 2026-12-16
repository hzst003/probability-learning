"use client";

import "katex/dist/katex.min.css";
import { BlockMath, InlineMath } from "react-katex";
import type { Phase01Formula } from "../types";

interface FormulaBlockProps {
  formula: Phase01Formula;
}

export function FormulaBlock({ formula }: FormulaBlockProps) {
  return (
    <div className="space-y-4">
      <p className="font-medium text-[#0F172A]">{formula.title}</p>
      <ul className="space-y-2 rounded-xl bg-[#F8FAFC] p-4 text-sm">
        {formula.symbols.map((item) => (
          <li key={item.symbol} className="flex flex-wrap gap-2">
            <span className="font-medium text-[#2563EB]">
              <InlineMath math={item.symbol} />
            </span>
            <span className="text-[#64748B]">— {item.meaning}</span>
          </li>
        ))}
      </ul>
      <div className="lesson-formula-scroll overflow-x-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <BlockMath math={formula.latex} />
      </div>
      <p>{formula.explanation}</p>
    </div>
  );
}
