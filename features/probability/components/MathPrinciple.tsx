import { BookOpen } from "lucide-react";
import type { Lesson } from "../types";
import { LessonSection } from "./LessonSection";

interface MathPrincipleProps {
  lesson: Lesson;
}

export function MathPrinciple({ lesson }: MathPrincipleProps) {
  return (
    <LessonSection
      index={3}
      title="数学原理"
      description="掌握完成本课所需的核心概念。"
    >
      <div className="mb-4 flex items-start gap-3">
        <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
        <p className="leading-7 text-[#0F172A]">
          {lesson.subtitle}。以下是本课需要重点理解的知识点：
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {lesson.knowledgePoints.map((point) => (
          <span
            key={point}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F172A]"
          >
            {point}
          </span>
        ))}
      </div>
    </LessonSection>
  );
}
