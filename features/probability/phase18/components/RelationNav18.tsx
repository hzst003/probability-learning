import Link from "next/link";
import { ArrowDown, Rocket } from "lucide-react";
import { formatLessonId, getLessonById } from "@/features/probability/utils/lessonHelpers";
import { RichText } from "../../phase02/components/RichText";
import { PHASE18_NEXT, PHASE18_RELATION } from "../types";

interface RelationNav18Props {
  lessonId: number;
}

const METHOD_GUIDE: [string, string, string][] = [
  ["描述一个随时间变化的随机系统", "随机过程 $\\{X(t):t\\ge0\\}$、状态空间、样本路径", "91"],
  ["下一步只取决于当前状态", "马尔可夫链：转移矩阵 $P$，$\\pi_{n+1}=\\pi_nP$", "92"],
  ["随机到达的事件计数与等待时间", "泊松过程：$N(t)\\sim\\text{Poisson}(\\lambda t)$，间隔 $\\sim\\text{Exp}(\\lambda)$", "93"],
  ["到达 + 服务 → 排队与等待", "M/M/1、M/M/c 排队模型（先检查 $\\rho<1$）", "94"],
  ["“多久之后发生”且有未观察完的数据", "生存函数 + Kaplan–Meier 估计（正确处理右删失）", "95"],
];

/** 页面底部：第 91—95 课知识链导航与方法选择表 */
export function RelationNav18({ lessonId }: RelationNav18Props) {
  const nextFirst = getLessonById(PHASE18_NEXT.id);
  return (
    <section id="relation" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-[#0F172A]">课程知识导航</h2>
      <p className="mt-1 text-sm leading-7 text-[#64748B]">
        前面的课程研究“某一个时刻”的随机变量；这 5 课让随机变量“动起来”：先认识随机过程，再学习两类最常用的过程（马尔可夫链、泊松过程），然后把它们用到排队与设备寿命这两个真实问题上。
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
            <tr>
              <th className="px-3 py-2">你想回答的问题</th>
              <th className="px-3 py-2">使用的方法</th>
              <th className="px-3 py-2">课程</th>
            </tr>
          </thead>
          <tbody>
            {METHOD_GUIDE.map(([q, m, id]) => (
              <tr key={id} className={`border-t border-[#F1F5F9] ${Number(id) === lessonId ? "bg-[#EFF6FF]" : ""}`}>
                <td className="px-3 py-2 text-[#334155]">{q}</td>
                <td className="px-3 py-2 font-medium text-[#0F172A]">
                  <RichText text={m} />
                </td>
                <td className="px-3 py-2 text-[#2563EB]">第 {id} 课</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ol className="mt-4 space-y-1">
        {PHASE18_RELATION.map((item, index) => {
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
              {index < PHASE18_RELATION.length - 1 ? (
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
          接下来：{PHASE18_NEXT.title}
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
