"use client";

import "katex/dist/katex.min.css";
import { BlockMath, InlineMath } from "react-katex";
import { LessonSection } from "./LessonSection";

interface FormulaDerivationProps {
  lessonTitle: string;
}

export function FormulaDerivation({ lessonTitle }: FormulaDerivationProps) {
  return (
    <LessonSection
      index={4}
      title="公式推导"
      description="使用 KaTeX 展示公式排版能力。本阶段仅放置通用示意公式，不伪造具体推导。"
    >
      <div className="space-y-4 text-sm leading-7 text-[#64748B]">
        <p>
          「{lessonTitle}」的完整推导将在后续课程内容阶段补充。当前先确认公式渲染链路可用：
        </p>
        <div className="lesson-formula-scroll rounded-xl bg-[#F8FAFC] p-4">
          <p className="mb-2 text-[#0F172A]">
            概率的规范性：对样本空间 <InlineMath math="\Omega" /> 有
          </p>
          <BlockMath math={"P(\\Omega) = 1"} />
          <p className="mb-2 mt-4 text-[#0F172A]">
            条件概率的一般形式：
          </p>
          <BlockMath math={"P(A\\mid B) = \\dfrac{P(A\\cap B)}{P(B)},\\quad P(B)>0"} />
          <p className="mb-2 mt-4 text-[#0F172A]">
            期望的离散示意：
          </p>
          <BlockMath math={"E[X] = \\sum_{i} x_i\\, P(X=x_i)"} />
        </div>
      </div>
    </LessonSection>
  );
}
