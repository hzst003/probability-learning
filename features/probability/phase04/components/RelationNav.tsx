import Link from "next/link";
import { ArrowDown, Rocket } from "lucide-react";
import { getLessonById, formatLessonId } from "@/features/probability/utils/lessonHelpers";
import { PHASE04_RELATION, PHASE04_UPCOMING } from "../types";

interface RelationNavProps {
  lessonId: number;
}

/** 页面底部：第 21—25 课之间的“问题链”导航 + 下一阶段（26—30 课）预告 */
export function RelationNav({ lessonId }: RelationNavProps) {
  return (
    <section
      id="relation"
      className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6"
    >
      <h2 className="text-lg font-semibold text-[#0F172A]">课程关系导航</h2>
      <p className="mt-1 text-sm leading-7 text-[#64748B]">
        五节课环环相扣：每一课解决的问题，都会引出下一课的问题。
      </p>

      <ol className="mt-4 space-y-1">
        {PHASE04_RELATION.map((item, index) => {
          const lesson = getLessonById(item.id);
          const active = item.id === lessonId;
          return (
            <li key={item.id}>
              <Link
                href={lesson?.route ?? `/probability/lesson/${item.id}`}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                  active
                    ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#2563EB]"
                }`}
              >
                <span
                  className={`inline-flex h-7 min-w-7 items-center justify-center rounded-lg px-2 text-xs font-semibold ${
                    active ? "bg-[#2563EB] text-white" : "bg-[#F1F5F9] text-[#475569]"
                  }`}
                >
                  {formatLessonId(item.id)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">第 {item.id} 课：</span>
                  {item.question}
                  {lesson ? <span className="ml-1 text-xs text-[#64748B]">（{lesson.title}）</span> : null}
                </span>
              </Link>
              {index < PHASE04_RELATION.length - 1 ? (
                <div className="flex justify-center py-1 text-[#94A3B8]" aria-hidden="true">
                  <ArrowDown className="h-5 w-5" />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="mt-6 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1D4ED8]">
          <Rocket className="h-4 w-4" />
          下一阶段预告
        </h3>
        <ul className="mt-2 space-y-1 text-sm leading-7 text-[#1E3A8A]">
          {PHASE04_UPCOMING.map((item) => (
            <li key={item.id}>
              第 {item.id} 课：{item.title}。
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
