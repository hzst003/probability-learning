import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { lessons } from "@/features/probability/data/lessons";
import { formatLessonId } from "@/features/probability/utils/lessonHelpers";
import { PHASE07_LESSON_IDS, PHASE07_TOC } from "../types";

interface StageSidebar7Props {
  lessonId: number;
}

/** 大屏左侧：本阶段（36—40 课）课程目录、学习进度、本课各节的锚点导航 */
export function StageSidebar7({ lessonId }: StageSidebar7Props) {
  const stageLessons = lessons.filter((lesson) => (PHASE07_LESSON_IDS as readonly number[]).includes(lesson.id));
  const currentIndex = stageLessons.findIndex((lesson) => lesson.id === lessonId);
  const percent = Math.round(((currentIndex + 1) / stageLessons.length) * 100);

  return (
    <div className="sticky top-24 max-h-[calc(100vh-7rem)] space-y-4 overflow-y-auto pr-1">
      <nav aria-label="本阶段课程目录" className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
        <p className="text-xs font-medium text-[#2563EB]">所属阶段：连续型随机变量与概率密度</p>
        <h2 className="mt-1 text-sm font-semibold text-[#0F172A]">正态分布与连续分布（36—40 课）</h2>
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>
              学习进度 {currentIndex + 1} / {stageLessons.length}
            </span>
            <span className="font-semibold text-[#2563EB]">{percent}%</span>
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#E2E8F0]"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="本阶段学习进度"
          >
            <div className="h-full rounded-full bg-[#2563EB]" style={{ width: `${percent}%` }} />
          </div>
        </div>
        <ul className="mt-3 space-y-1">
          {stageLessons.map((lesson, index) => {
            const active = lesson.id === lessonId;
            const done = index < currentIndex;
            return (
              <li key={lesson.id}>
                <Link
                  href={lesson.route}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm transition ${
                    active ? "bg-[#2563EB] font-medium text-white" : "text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                  ) : (
                    <Circle className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-[#94A3B8]"}`} />
                  )}
                  <span className="min-w-0 truncate">
                    {formatLessonId(lesson.id)} {lesson.title}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="本课目录" className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
        <h2 className="mb-2 text-sm font-semibold text-[#0F172A]">本课内容</h2>
        <ul className="space-y-0.5">
          {PHASE07_TOC.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="block rounded-md px-2 py-1.5 text-sm text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#2563EB]"
              >
                {item.label}
              </a>
            </li>
          ))}
          <li>
            <a
              href="#relation"
              className="block rounded-md px-2 py-1.5 text-sm text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#2563EB]"
            >
              课程知识导航
            </a>
          </li>
        </ul>
      </nav>
    </div>
  );
}
