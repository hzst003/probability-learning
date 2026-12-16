import { Lightbulb } from "lucide-react";
import type { Lesson } from "../types";
import { LessonSection } from "./LessonSection";

interface RealProblemProps {
  lesson: Lesson;
}

export function RealProblem({ lesson }: RealProblemProps) {
  return (
    <LessonSection
      index={1}
      title="真实问题"
      description="先从生活、商业或工程场景进入。"
    >
      <div className="flex gap-3 rounded-xl bg-[#F8FAFC] p-4">
        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
        <div>
          <p className="leading-7 text-[#0F172A]">{lesson.realProblem}</p>
          <p className="mt-3 text-sm leading-6 text-[#64748B]">
            本课将沿着这条真实问题，逐步抽象成可计算的概率问题。完整情景展开与案例细节将在后续教学内容阶段完善。
          </p>
        </div>
      </div>
    </LessonSection>
  );
}
