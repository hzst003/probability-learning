import Link from "next/link";
import { ArrowDown, Rocket } from "lucide-react";
import { formatLessonId, getLessonById } from "@/features/probability/utils/lessonHelpers";
import { RichText } from "../../phase02/components/RichText";
import { PHASE17_NEXT, PHASE17_RELATION } from "../types";

interface RelationNav17Props {
  lessonId: number;
}

const METHOD_GUIDE: [string, string, string][] = [
  ["一个数值自变量预测一个数值结果", "一元线性回归 $\\hat y=b_0+b_1x$", "86"],
  ["怎样确定“最好”的直线", "最小二乘法：残差平方和最小", "87"],
  ["多个因素同时影响一个结果", "多元线性回归（QR 分解求解）", "88"],
  ["检查模型假设是否成立", "残差图、QQ 图、杠杆值与 Cook 距离", "89"],
  ["从数据到结论的完整流程", "建模 → 检验 → 诊断 → 交叉验证 → 预测 → 报告", "90"],
];

/** 页面底部：第 86—90 课知识链导航与方法选择表 */
export function RelationNav17({ lessonId }: RelationNav17Props) {
  const nextFirst = getLessonById(PHASE17_NEXT.id);
  return (
    <section id="relation" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-[#0F172A]">课程知识导航</h2>
      <p className="mt-1 text-sm leading-7 text-[#64748B]">
        相关分析（第 85 课）回答“两个变量是否一起变化”；回归分析进一步给出具体的预测公式，并要求我们检查残差、验证预测能力，最后把结果写成可以向业务方解释的结论。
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
        {PHASE17_RELATION.map((item, index) => {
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
              {index < PHASE17_RELATION.length - 1 ? (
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
          接下来：{PHASE17_NEXT.title}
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
