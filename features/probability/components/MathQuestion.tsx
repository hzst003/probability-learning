import { HelpCircle } from "lucide-react";
import type { Lesson } from "../types";
import { LessonSection } from "./LessonSection";

interface MathQuestionProps {
  lesson: Lesson;
}

export function MathQuestion({ lesson }: MathQuestionProps) {
  return (
    <LessonSection
      index={2}
      title="数学问题"
      description="把现实问题转化成明确的数学问题。"
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
          <p className="leading-7 text-[#0F172A]">
            围绕「{lesson.title}」，我们需要回答：在给定条件下，相关随机结果的概率、分布或数字特征如何准确描述与计算？
          </p>
        </div>
        <ul className="list-disc space-y-2 pl-6 text-sm leading-6 text-[#64748B]">
          <li>明确研究对象与可观测结果</li>
          <li>写出需要求解的概率或参数问题</li>
          <li>确定本课对应的数学语言与符号</li>
        </ul>
      </div>
    </LessonSection>
  );
}
