"use client";

import { useState } from "react";
import "katex/dist/katex.min.css";
import { BlockMath } from "react-katex";
import {
  LESSON16_TABLE,
  formatProb,
  summarizeContingency,
} from "../utils/probability";
import { ConditionalVenn, type VennGiven } from "../visuals/ConditionalVenn";

const OPTIONS: { id: VennGiven; label: string; hint: string }[] = [
  { id: "none", label: "没有已知条件", hint: "在全部 1000 个产品里看" },
  { id: "B", label: "已知：产品出现故障（B）", hint: "只在 100 个故障产品里看" },
  { id: "A", label: "已知：产品有焊接问题（A）", hint: "只在 80 个有焊接问题的产品里看" },
];

export function ConditionalDemo() {
  const [given, setGiven] = useState<VennGiven>("B");
  const s = summarizeContingency(LESSON16_TABLE);
  const t = LESSON16_TABLE;

  const pAGivenB = s.pAGivenB ?? NaN;
  const pBGivenA = s.pBGivenA ?? NaN;

  let formula: string[];
  let meaning: string;
  if (given === "none") {
    formula = [
      `P(A)=\\dfrac{${s.nA}}{${s.total}}=${formatProb(s.pA)}`,
      `P(B)=\\dfrac{${s.nB}}{${s.total}}=${formatProb(s.pB)}`,
    ];
    meaning = `没有任何已知条件时，范围是全部 ${s.total} 个产品：有焊接问题的概率是 ${formatProb(s.pA)}，出现故障的概率是 ${formatProb(s.pB)}。`;
  } else if (given === "B") {
    formula = [
      `P(A\\mid B)=\\dfrac{P(A\\cap B)}{P(B)}=\\dfrac{${formatProb(s.pAB)}}{${formatProb(s.pB)}}=${formatProb(pAGivenB)}`,
      `\\text{缩小范围后直接数：}\\dfrac{${t.ab}}{${s.nB}}=${formatProb(pAGivenB)}`,
    ];
    meaning = `已知故障后，样本空间从 ${s.total} 个缩小到 ${s.nB} 个，其中 ${t.ab} 个有焊接问题，所以概率从 ${formatProb(s.pA)} 变成 ${formatProb(pAGivenB)}。`;
  } else {
    formula = [
      `P(B\\mid A)=\\dfrac{P(A\\cap B)}{P(A)}=\\dfrac{${formatProb(s.pAB)}}{${formatProb(s.pA)}}=${formatProb(pBGivenA)}`,
      `\\text{缩小范围后直接数：}\\dfrac{${t.ab}}{${s.nA}}=${formatProb(pBGivenA)}`,
    ];
    meaning = `已知有焊接问题后，样本空间从 ${s.total} 个缩小到 ${s.nA} 个，其中 ${t.ab} 个故障，所以概率从 ${formatProb(s.pB)} 变成 ${formatProb(pBGivenA)}。`;
  }

  return (
    <div className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-[#0F172A]">第一步：选择“已知条件”</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {OPTIONS.map((option) => {
            const active = option.id === given;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setGiven(option.id)}
                className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                  active
                    ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#2563EB]"
                }`}
              >
                <span className="block font-semibold">{option.label}</span>
                <span className="block text-xs text-[#64748B]">{option.hint}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-2">
        <ConditionalVenn given={given} />
      </div>

      <div className="space-y-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4" role="status">
        <p className="text-sm font-semibold text-[#166534]">第二步：计算</p>
        <div className="lesson-formula-scroll text-center">
          {formula.map((line, index) => (
            <BlockMath key={index} math={line} />
          ))}
        </div>
        <p className="text-sm leading-7 text-[#14532D]">{meaning}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm leading-7">
          <p className="font-semibold text-[#0F172A]">P(A|B)：已知故障，有焊接问题</p>
          <p className="text-[#475569]">
            {t.ab} ÷ {s.nB} = <span className="font-semibold text-[#2563EB]">{formatProb(pAGivenB)}</span>
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm leading-7">
          <p className="font-semibold text-[#0F172A]">P(B|A)：已知有焊接问题，故障</p>
          <p className="text-[#475569]">
            {t.ab} ÷ {s.nA} = <span className="font-semibold text-[#2563EB]">{formatProb(pBGivenA)}</span>
          </p>
        </div>
      </div>
      <p className="rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 text-sm leading-7 text-[#9A3412]">
        分子都是 {t.ab}，但分母不同（条件不同），所以 P(A|B) = {formatProb(pAGivenB)} 与 P(B|A) = {formatProb(pBGivenA)} 不相等。
      </p>
    </div>
  );
}
