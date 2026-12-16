"use client";

import { stages } from "@/features/probability/data/stages";
import { useLessonStore } from "@/features/probability/store/lessonStore";

export function StageFilter() {
  const selectedStageId = useLessonStore((state) => state.selectedStageId);
  const setSelectedStageId = useLessonStore((state) => state.setSelectedStageId);
  const clearFilters = useLessonStore((state) => state.clearFilters);
  const searchQuery = useLessonStore((state) => state.searchQuery);

  const hasFilters = selectedStageId !== null || searchQuery.trim().length > 0;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <select
        value={selectedStageId ?? ""}
        onChange={(event) => {
          const value = event.target.value;
          setSelectedStageId(value ? Number(value) : null);
        }}
        className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 sm:w-64"
      >
        <option value="">全部阶段</option>
        {stages.map((stage) => (
          <option key={stage.id} value={stage.id}>
            阶段 {stage.id}：{stage.title}
          </option>
        ))}
      </select>

      {hasFilters ? (
        <button
          type="button"
          onClick={clearFilters}
          className="rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm font-medium text-[#64748B] transition hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          清空筛选
        </button>
      ) : null}
    </div>
  );
}
