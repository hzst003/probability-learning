import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { lessons } from "@/features/probability/data/lessons";
import { formatLessonId } from "@/features/probability/utils/lessonHelpers";
import { PHASE02_STAGE_TITLE, PHASE02_TOC, type Phase02TocItem } from "../types";
import { LessonNav2 } from "./LessonNav2";

interface CourseLayout2Props {
  lessonId: number;
  title: string;
  english: string;
  question: string;
  children: ReactNode;
  /** 以下为可选参数：默认保持阶段二（第 11—20 课目录）的显示 */
  stageTitle?: string;
  stageLessonIds?: number[];
  toc?: Phase02TocItem[];
  /** 可选：传入后在大屏左侧显示该侧边栏，并隐藏右侧的“本课目录” */
  sidebar?: ReactNode;
}

export function CourseLayout2({
  lessonId,
  title,
  english,
  question,
  children,
  stageTitle = PHASE02_STAGE_TITLE,
  stageLessonIds,
  toc = PHASE02_TOC,
  sidebar,
}: CourseLayout2Props) {
  const stageLessons = stageLessonIds
    ? lessons.filter((lesson) => stageLessonIds.includes(lesson.id))
    : lessons.filter((lesson) => lesson.stageId === 2);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
      {/* 1. 顶部导航 */}
      <div className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/probability#courses"
          className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:text-[#1D4ED8]"
        >
          <ChevronLeft className="h-4 w-4" />
          返回课程目录
        </Link>
        <span className="font-medium text-[#0F172A]">{stageTitle}</span>
        <span className="rounded-md bg-[#EFF6FF] px-2 py-1 text-xs font-semibold text-[#1D4ED8]">
          第 {formatLessonId(lessonId)} 课 / 100 课
        </span>
      </div>

      {/* 2. 课程标题 */}
      <header className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-10 min-w-10 items-center justify-center rounded-xl bg-[#2563EB] px-3 text-sm font-semibold text-white">
            {formatLessonId(lessonId)}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
              {title}
            </h1>
            <p className="text-sm text-[#64748B]">{english}</p>
          </div>
        </div>
        <p className="mt-4 rounded-xl bg-[#F8FAFC] px-4 py-3 text-[15px] leading-7 text-[#334155]">
          <span className="font-semibold text-[#2563EB]">本课要解决的问题：</span>
          {question}
        </p>

        <nav
          aria-label={`${stageTitle}课程`}
          className="mt-4 flex gap-2 overflow-x-auto pb-1"
        >
          {stageLessons.map((lesson) => {
            const active = lesson.id === lessonId;
            return (
              <Link
                key={lesson.id}
                href={lesson.route}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#2563EB] text-white"
                    : "bg-[#F1F5F9] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                }`}
              >
                {formatLessonId(lesson.id)} {lesson.title}
              </Link>
            );
          })}
        </nav>
      </header>

      <div className="mt-5 flex gap-6">
        {sidebar ? (
          <aside className="hidden w-60 shrink-0 lg:block">{sidebar}</aside>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="space-y-5">{children}</div>
          {/* 10. 课程导航 */}
          <LessonNav2 lessonId={lessonId} />
        </div>

        <aside className={`hidden w-48 shrink-0 ${sidebar ? "" : "xl:block"}`}>
          <div className="sticky top-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold text-[#0F172A]">本课目录</h2>
            <ul className="space-y-1">
              {toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="block rounded-lg px-2 py-1.5 text-sm text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
