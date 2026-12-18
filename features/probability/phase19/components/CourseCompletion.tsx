import Link from "next/link";
import { Award, CheckCircle2, LayoutGrid } from "lucide-react";
import { lessons } from "@/features/probability/data/lessons";
import { stages } from "@/features/probability/data/stages";

/** 第 100 课末尾：全部课程完成提示（不改变首页结构） */
export function CourseCompletion() {
  return (
    <section id="course-complete" className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#BBF7D0] bg-gradient-to-br from-[#F0FDF4] to-[#EFF6FF] p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#16A34A] text-white">
          <Award className="h-7 w-7" />
        </span>
        <div>
          <h2 className="text-xl font-semibold text-[#14532D]">恭喜你完成了概率论 100 课！</h2>
          <p className="text-sm text-[#166534]">
            共 {stages.length} 个阶段、{lessons.length} 节课：从“什么是随机事件”一路走到“用真实生产数据做完整的概率分析”。
          </p>
        </div>
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {stages.map((stage) => (
          <li key={stage.id} className="flex gap-2 rounded-xl border border-[#DCFCE7] bg-white/80 px-3 py-2 text-sm text-[#334155]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
            <span>
              <b className="text-[#0F172A]">
                阶段 {stage.id}：{stage.title}
              </b>
              <span className="ml-1 text-xs text-[#64748B]">
                第 {stage.startLesson}—{stage.endLesson} 课
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 rounded-xl border border-[#BFDBFE] bg-white/80 p-4 text-sm leading-7 text-[#1E3A8A]">
        <p className="font-semibold">接下来可以这样继续练习：</p>
        <ul className="list-disc pl-5">
          <li>把你自己工作中的数据整理成 CSV，导入本课的“生产数据概率分析实验室”，从数据检查做到结论报告。</li>
          <li>遇到新问题时，先问三个问题：随机的是什么？已知的概率和数据是什么？事件之间是否独立？</li>
          <li>任何结论都同时报告“估计值 + 不确定性（区间或分布）+ 前提假设”。</li>
        </ul>
      </div>
      <Link
        href="/probability#courses"
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#15803D]"
      >
        <LayoutGrid className="h-4 w-4" />
        返回课程目录，随时复习任意一课
      </Link>
    </section>
  );
}
