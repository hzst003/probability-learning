"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { lessons } from "@/features/probability/data/lessons";
import { formatLessonId } from "@/features/probability/utils/lessonHelpers";

interface CourseSidebarProps {
  currentId: number;
}

export function CourseSidebar({ currentId }: CourseSidebarProps) {
  const [open, setOpen] = useState(false);
  const phaseLessons = lessons.filter((lesson) => lesson.stageId === 1);

  const list = (
    <ul className="space-y-1">
      {phaseLessons.map((lesson) => {
        const active = lesson.id === currentId;
        return (
          <li key={lesson.id}>
            <Link
              href={lesson.route}
              onClick={() => setOpen(false)}
              className={`block rounded-xl px-3 py-2.5 text-sm transition ${
                active
                  ? "bg-[#2563EB] text-white"
                  : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              }`}
            >
              <span className={`mr-2 font-semibold ${active ? "text-white" : "text-[#2563EB]"}`}>
                {formatLessonId(lesson.id)}
              </span>
              {lesson.title}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <div className="mb-4 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium text-[#0F172A]"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          第一阶段目录
        </button>
        {open ? (
          <div className="mt-3 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-sm">
            {list}
          </div>
        ) : null}
      </div>

      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-[#0F172A]">
            第一阶段 · 10 课
          </h2>
          {list}
        </div>
      </aside>
    </>
  );
}
