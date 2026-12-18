import Link from "next/link";
import { ArrowDown, Rocket } from "lucide-react";
import { formatLessonId, getLessonById } from "@/features/probability/utils/lessonHelpers";
import { RichText } from "../../phase02/components/RichText";
import { PHASE13_NEXT, PHASE13_RELATION } from "../types";

interface RelationNav13Props {
  lessonId: number;
}

/** 页面底部：第 66—70 课知识链导航 */
export function RelationNav13({ lessonId }: RelationNav13Props) {
  const nextFirst = getLessonById(PHASE13_NEXT.id);
  return (
    <section id="relation" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-[#0F172A]">课程知识导航</h2>
      <p className="mt-1 text-sm leading-7 text-[#64748B]">
        从中心极限定理到样本量、正态近似与蒙特卡洛，再到综合收敛实验：把“大量随机样本呈现规律”串成一条链。
      </p>

      <ol className="mt-4 space-y-1">
        {PHASE13_RELATION.map((item, index) => {
          const lesson = getLessonById(item.id);
          const active = item.id === lessonId;
          return (
            <li key={item.id}>
              <Link
                href={lesson?.route ?? `/probability/lesson/${item.id}`}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                  active ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]" : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#2563EB]"
                }`}
              >
                <span
                  className={`inline-flex h-7 min-w-7 items-center justify-center rounded-lg px-2 text-xs font-semibold ${active ? "bg-[#2563EB] text-white" : "bg-[#F1F5F9] text-[#475569]"}`}
                >
                  {formatLessonId(item.id)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block">
                    <span className="font-semibold">第 {item.id} 课：</span>
                    {lesson?.title}（{item.question}）
                  </span>
                  <span className="block text-xs text-[#64748B]">
                    <RichText text={item.hint} />
                  </span>
                </span>
              </Link>
              {index < PHASE13_RELATION.length - 1 ? (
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
          接下来：{PHASE13_NEXT.title}
        </h3>
        <p className="mt-2 text-sm leading-7 text-[#1E3A8A]">
          {nextFirst ? (
            <Link href={nextFirst.route} className="hover:underline">
              第 {nextFirst.id} 课：{nextFirst.title}
            </Link>
          ) : (
            "后续课程"
          )}
        </p>
      </div>
    </section>
  );
}
