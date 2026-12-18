import Link from "next/link";
import { ArrowLeft, ArrowRight, LayoutGrid } from "lucide-react";
import { formatLessonId, getAdjacentLessons } from "@/features/probability/utils/lessonHelpers";

interface LessonNav2Props {
  lessonId: number;
}

export function LessonNav2({ lessonId }: LessonNav2Props) {
  const { previous, next } = getAdjacentLessons(lessonId);

  return (
    <nav
      aria-label="课程导航"
      className="mt-6 grid grid-cols-2 gap-2 border-t border-[#E2E8F0] pt-5 sm:mt-8 sm:grid-cols-3 sm:gap-3 sm:pt-6"
    >
      {previous ? (
        <Link
          href={previous.route}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm font-medium text-[#0F172A] transition hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="min-w-0 truncate">
            上一课：{formatLessonId(previous.id)} {previous.title}
          </span>
        </Link>
      ) : (
        <span className="inline-flex items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] px-4 py-3 text-sm text-[#94A3B8]">
          已是第一课
        </span>
      )}

      <Link
        href="/probability#courses"
        className="order-last col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-medium text-[#475569] ring-1 ring-[#E2E8F0] transition hover:bg-[#EFF6FF] hover:text-[#2563EB] sm:order-none sm:col-span-1"
      >
        <LayoutGrid className="h-4 w-4" />
        返回课程目录
      </Link>

      {next ? (
        <Link
          href={next.route}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
        >
          <span className="min-w-0 truncate">
            下一课：{formatLessonId(next.id)} {next.title}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
      ) : (
        <span className="inline-flex items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] px-4 py-3 text-sm text-[#94A3B8]">
          已是最后一课
        </span>
      )}
    </nav>
  );
}

