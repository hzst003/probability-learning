import Link from "next/link";
import { ArrowLeft, ArrowRight, LayoutGrid } from "lucide-react";
import { getAdjacentLessons, formatLessonId } from "@/features/probability/utils/lessonHelpers";

interface LessonNavigationProps {
  lessonId: number;
}

export function LessonNavigation({ lessonId }: LessonNavigationProps) {
  const { previous, next } = getAdjacentLessons(lessonId);

  return (
    <nav className="mt-8 flex flex-col gap-3 border-t border-[#E2E8F0] pt-6 sm:flex-row sm:items-center sm:justify-between">
      {previous && previous.stageId === 1 ? (
        <Link
          href={previous.route}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm font-medium text-[#0F172A] transition hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4" />
          上一课：{formatLessonId(previous.id)} {previous.title}
        </Link>
      ) : (
        <span className="inline-flex items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] px-4 py-3 text-sm text-[#94A3B8]">
          已是第一阶段第一课
        </span>
      )}

      <Link
        href="/probability#courses"
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F8FAFC] px-4 py-3 text-sm font-medium text-[#64748B] transition hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
      >
        <LayoutGrid className="h-4 w-4" />
        返回课程目录
      </Link>

      {next ? (
        <Link
          href={next.route}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
        >
          下一课：{formatLessonId(next.id)} {next.title}
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <span className="inline-flex items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] px-4 py-3 text-sm text-[#94A3B8]">
          已是最后一课
        </span>
      )}
    </nav>
  );
}
