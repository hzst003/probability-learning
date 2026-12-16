"use client";

import { Search } from "lucide-react";
import { useLessonStore } from "@/features/probability/store/lessonStore";

export function SearchLessons() {
  const searchQuery = useLessonStore((state) => state.searchQuery);
  const setSearchQuery = useLessonStore((state) => state.setSearchQuery);

  return (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">搜索课程</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
      <input
        type="search"
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder="搜索课程名称或编号，例如：贝叶斯 / 19"
        className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-3 text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
      />
    </label>
  );
}
