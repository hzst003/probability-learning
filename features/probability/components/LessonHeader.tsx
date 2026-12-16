import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Lesson, Stage } from "../types";
import { formatLessonId, getLessonPositionLabel } from "../utils/lessonHelpers";

interface LessonHeaderProps {
  lesson: Lesson;
  stage: Stage;
}

export function LessonHeader({ lesson, stage }: LessonHeaderProps) {
  return (
    <header className="space-y-5 border-b border-[#E2E8F0] pb-6">
      <Link
        href="/probability#courses"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8]"
      >
        <ArrowLeft className="h-4 w-4" />
        返回课程首页
      </Link>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-[#64748B]">
          <span className="rounded-md bg-[#2563EB]/10 px-2.5 py-1 font-medium text-[#2563EB]">
            阶段 {stage.id}
          </span>
          <span>{stage.title}</span>
          <span className="text-[#CBD5E1]">·</span>
          <span>{getLessonPositionLabel(lesson.id)}</span>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <span className="inline-flex h-10 min-w-10 items-center justify-center rounded-xl bg-[#0F172A] px-3 text-sm font-semibold text-white">
            {formatLessonId(lesson.id)}
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
            {lesson.title}
          </h1>
        </div>

        <p className="max-w-3xl text-base leading-7 text-[#64748B]">
          {lesson.subtitle}
        </p>
      </div>
    </header>
  );
}
