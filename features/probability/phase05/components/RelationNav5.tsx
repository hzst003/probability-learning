import Link from "next/link";
import { ArrowDown, Rocket } from "lucide-react";
import { formatLessonId, getLessonById } from "@/features/probability/utils/lessonHelpers";
import { PHASE05_RELATION } from "../types";

interface RelationNav5Props {
  lessonId: number;
}

/** 页面底部：第 26—30 课之间的“问题链”导航 */
export function RelationNav5({ lessonId }: RelationNav5Props) {
  const nextLesson = getLessonById(31);
  return (
    <section id="relation" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-[#0F172A]">课程关系导航</h2>
      <p className="mt-1 text-sm leading-7 text-[#64748B]">四种分布回答四类不同的问题，最后一课学习如何在真实问题中选择模型。</p>

      <ol className="mt-4 space-y-1">
        {PHASE05_RELATION.map((item, index) => {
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
              {index < PHASE05_RELATION.length - 1 ? (
                <div className="flex justify-center py-1 text-[#94A3B8]" aria-hidden="true">
                  <ArrowDown className="h-5 w-5" />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      {lessonId === 30 && nextLesson ? (
        <div className="mt-6 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1D4ED8]">
            <Rocket className="h-4 w-4" />
            下一阶段预告
          </h3>
          <p className="mt-2 text-sm leading-7 text-[#1E3A8A]">
            第 31 课起进入连续型随机变量：{nextLesson.title}。从“数得清”的离散分布走向“量出来”的连续分布。
          </p>
        </div>
      ) : null}
    </section>
  );
}
