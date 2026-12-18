import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { lessons } from "@/features/probability/data/lessons";
import { formatLessonId } from "@/features/probability/utils/lessonHelpers";
import type { Phase02TocItem } from "../../phase02/types";
import { PHASE18_LESSON_IDS, PHASE18_TOC } from "../types";

interface StageSidebar18Props {
  lessonId: number;
  /** 以下为可选参数：默认显示第 91—95 课 */
  lessonIds?: readonly number[];
  toc?: Phase02TocItem[];
  heading?: string;
}

/** 大屏左侧：本小节课程目录与锚点 */
export function StageSidebar18({ lessonId, lessonIds = PHASE18_LESSON_IDS, toc = PHASE18_TOC, heading = "随机过程与实际应用（91—95 课）" }: StageSidebar18Props) {
  const stageLessons = lessons.filter((lesson) => lessonIds.includes(lesson.id));
  const currentIndex = stageLessons.findIndex((lesson) => lesson.id === lessonId);
  const percent = Math.round(((currentIndex + 1) / stageLessons.length) * 100);

  return (
    <div className="sticky top-24 max-h-[calc(100vh-7rem)] space-y-4 overflow-y-auto pr-1">
      <nav aria-label="本阶段课程目录" className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
        <p className="text-xs font-medium text-[#2563EB]">阶段 10：高级概率与综合应用</p>
        <h2 className="mt-1 text-sm font-semibold text-[#0F172A]">{heading}</h2>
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
          {toc.map((item) => (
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
