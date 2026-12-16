"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Stage } from "@/features/probability/types";
import { getStageLessonCount } from "@/features/probability/utils/courseHelpers";
import { formatLessonId } from "@/features/probability/utils/lessonHelpers";
import { useLessonStore } from "@/features/probability/store/lessonStore";

const accentColors = [
  "bg-[#EFF6FF] text-[#2563EB]",
  "bg-[#ECFDF5] text-[#059669]",
  "bg-[#FFF7ED] text-[#EA580C]",
  "bg-[#F5F3FF] text-[#7C3AED]",
  "bg-[#FDF2F8] text-[#DB2777]",
  "bg-[#F0FDFA] text-[#0D9488]",
  "bg-[#FEF3C7] text-[#D97706]",
  "bg-[#EEF2FF] text-[#4F46E5]",
  "bg-[#F1F5F9] text-[#334155]",
  "bg-[#ECFEFF] text-[#0891B2]",
];

interface StageCardProps {
  stage: Stage;
}

export function StageCard({ stage }: StageCardProps) {
  const setSelectedStageId = useLessonStore((state) => state.setSelectedStageId);
  const lessonCount = getStageLessonCount(stage);
  const accent = accentColors[(stage.id - 1) % accentColors.length];

  return (
    <article
      id={`stage-${stage.id}`}
      className="flex h-full flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
    >
      <div
        className={`inline-flex w-fit rounded-lg px-2.5 py-1 text-xs font-semibold ${accent}`}
      >
        阶段 {String(stage.id).padStart(2, "0")}
      </div>
      <h3 className="mt-3 text-lg font-semibold text-[#0F172A]">{stage.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-[#64748B]">
        {stage.description}
      </p>
      <div className="mt-4 space-y-1 text-sm text-[#64748B]">
        <p>
          起始课程：第 {formatLessonId(stage.startLesson)} 课
        </p>
        <p>
          结束课程：第 {formatLessonId(stage.endLesson)} 课
        </p>
        <p>课程数量：{lessonCount} 课</p>
      </div>
      {stage.id === 1 ? (
        <Link
          href="/probability/lesson/01"
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm font-medium text-[#0F172A] transition hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          进入学习
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => {
            setSelectedStageId(stage.id);
            document.getElementById("courses")?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }}
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm font-medium text-[#0F172A] transition hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          进入学习
          <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </article>
  );
}
