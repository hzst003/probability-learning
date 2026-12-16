"use client";

import { stages } from "@/features/probability/data/stages";
import { filterLessons } from "@/features/probability/utils/courseHelpers";
import { useLessonStore } from "@/features/probability/store/lessonStore";
import { CourseProgress } from "./CourseProgress";
import { LessonCard } from "./LessonCard";
import { SearchLessons } from "./SearchLessons";
import { StageFilter } from "./StageFilter";

export function LessonList() {
  const searchQuery = useLessonStore((state) => state.searchQuery);
  const selectedStageId = useLessonStore((state) => state.selectedStageId);

  const filteredLessons = filterLessons({
    query: searchQuery,
    stageId: selectedStageId,
  });

  return (
    <section id="courses" className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            全部课程
          </h2>
          <p className="mt-2 text-sm text-[#64748B]">
            支持按课程名称、课程编号搜索，并与阶段筛选组合使用。
          </p>
        </div>
        <CourseProgress />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm lg:flex-row lg:items-center">
        <SearchLessons />
        <StageFilter />
      </div>

      {filteredLessons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white px-6 py-16 text-center">
          <p className="text-base font-medium text-[#0F172A]">没有找到匹配的课程</p>
          <p className="mt-2 text-sm text-[#64748B]">
            请尝试更换关键词，或清空阶段筛选后再搜索。
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredLessons.map((lesson) => (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              stage={stages.find((stage) => stage.id === lesson.stageId)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
