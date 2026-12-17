import Link from "next/link";
import { ArrowDown, Rocket } from "lucide-react";
import { formatLessonId, getLessonById } from "@/features/probability/utils/lessonHelpers";
import { PHASE06_RELATION, PHASE06_UPCOMING } from "../types";

interface RelationNav6Props {
  lessonId: number;
}

/** 页面底部：第 31—35 课之间的“知识链”导航，以及第 36—40 课（正态分布）预告 */
export function RelationNav6({ lessonId }: RelationNav6Props) {
  return (
    <section id="relation" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-[#0F172A]">课程知识导航</h2>
      <p className="mt-1 text-sm leading-7 text-[#64748B]">
        从“什么是连续型随机变量”出发，一步步学会用密度、面积来计算概率，再认识两个最重要的连续型分布。
      </p>

      <ol className="mt-4 space-y-1">
        {PHASE06_RELATION.map((item, index) => {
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
                  <span className="block">
                    <span className="font-semibold">第 {item.id} 课：</span>
                    {item.question}
                  </span>
                  <span className="block text-xs text-[#64748B]">{item.hint}</span>
                </span>
              </Link>
              {index < PHASE06_RELATION.length - 1 ? (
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
          下一阶段预告：第 36—40 课（正态分布）
        </h3>
        <ul className="mt-2 grid gap-1 text-sm leading-7 text-[#1E3A8A] sm:grid-cols-2">
          {PHASE06_UPCOMING.map((item) => (
            <li key={item.id}>
              <Link href={`/probability/lesson/${item.id}`} className="hover:text-[#2563EB] hover:underline">
                第 {item.id} 课：{item.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
