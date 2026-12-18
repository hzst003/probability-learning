import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Lesson, Stage } from "@/features/probability/types";
import { formatLessonId } from "@/features/probability/utils/lessonHelpers";

interface LessonCardProps {
  lesson: Lesson;
  stage?: Stage;
}

export function LessonCard({ lesson, stage }: LessonCardProps) {
  return (
    <article className="relative flex h-full flex-col rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition hover:border-[#BFDBFE] active:bg-[#F8FAFC] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg bg-[#0F172A] px-2 text-sm font-semibold text-white">
          {formatLessonId(lesson.id)}
        </span>
        {stage ? (
          <span className="rounded-md bg-[#F8FAFC] px-2 py-1 text-xs text-[#64748B]">
            {stage.title}
          </span>
        ) : null}
      </div>
      <h3 className="mt-3 text-base font-semibold text-[#0F172A]">
        {lesson.title}
      </h3>
      <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-[#64748B] sm:line-clamp-none">
        {lesson.realProblem}
      </p>
      <Link
        href={lesson.route}
        className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[#2563EB] after:absolute after:inset-0 after:rounded-2xl hover:text-[#1D4ED8] sm:mt-4"
      >
        进入课程
        <ArrowRight className="h-4 w-4" />
      </Link>
    </article>
  );
}
