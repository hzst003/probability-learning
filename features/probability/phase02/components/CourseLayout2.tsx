import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { lessons } from "@/features/probability/data/lessons";
import { MobileLessonToc } from "@/features/probability/components/MobileLessonToc";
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
    <div className="mx-auto max-w-[1200px] px-3 pt-4 pb-20 sm:px-6 sm:py-6 lg:px-8">
      {/* 1. 顶部导航 */}
      <div className="flex flex-col gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-4 sm:py-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/probability#courses"
            className="-mx-1 inline-flex min-h-10 items-center gap-1 rounded-lg px-1 font-medium text-[#2563EB] hover:text-[#1D4ED8]"
          >
            <ChevronLeft className="h-4 w-4" />
            返回课程目录
          </Link>
          <span className="shrink-0 rounded-md bg-[#EFF6FF] px-2 py-1 text-xs font-semibold text-[#1D4ED8] sm:hidden">
            第 {formatLessonId(lessonId)} 课 / 100 课
          </span>
        </div>
        <span className="text-[13px] leading-5 font-medium text-[#475569] sm:text-sm sm:text-[#0F172A]">{stageTitle}</span>
        <span className="hidden rounded-md bg-[#EFF6FF] px-2 py-1 text-xs font-semibold text-[#1D4ED8] sm:inline">
          第 {formatLessonId(lessonId)} 课 / 100 课
        </span>
      </div>

      {/* 2. 课程标题 */}
      <header className="mt-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:mt-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 min-w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] px-3 text-sm font-semibold text-white">
            {formatLessonId(lessonId)}
          </span>
          <div className="min-w-0">
            <h1 className="text-xl leading-tight font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-0.5 text-xs text-[#64748B] sm:text-sm">{english}</p>
          </div>
        </div>
        <p className="mt-3 rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-[15px] leading-7 text-[#334155] sm:mt-4 sm:px-4 sm:py-3">
          <span className="font-semibold text-[#2563EB]">本课要解决的问题：</span>
          {question}
        </p>

        <nav
          aria-label={`${stageTitle}课程`}
          className="-mx-4 mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-4 sm:px-0"
        >
          {stageLessons.map((lesson) => {
            const active = lesson.id === lessonId;
            return (
              <Link
                key={lesson.id}
                href={lesson.route}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 snap-start rounded-lg px-3 py-2 text-xs font-medium transition sm:py-1.5 ${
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

      <div className="mt-3 flex gap-6 sm:mt-5">
        {sidebar ? (
          <aside className="hidden w-60 shrink-0 lg:block">{sidebar}</aside>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="space-y-3 sm:space-y-5">{children}</div>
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
      <MobileLessonToc items={toc} hideClassName={sidebar ? "lg:hidden" : "xl:hidden"} />
    </div>
  );
}
