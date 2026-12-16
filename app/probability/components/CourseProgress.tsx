"use client";

import { filterLessons } from "@/features/probability/utils/courseHelpers";
import { getTotalLessonCount } from "@/features/probability/utils/courseHelpers";
import { useLessonStore } from "@/features/probability/store/lessonStore";

export function CourseProgress() {
  const searchQuery = useLessonStore((state) => state.searchQuery);
  const selectedStageId = useLessonStore((state) => state.selectedStageId);
  const matched = filterLessons({
    query: searchQuery,
    stageId: selectedStageId,
  }).length;
  const total = getTotalLessonCount();

  return (
    <div className="text-sm text-[#64748B]">
      当前显示 <span className="font-medium text-[#0F172A]">{matched}</span> / {total} 课
    </div>
  );
}
