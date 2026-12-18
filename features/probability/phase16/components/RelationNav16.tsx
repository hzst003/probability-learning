import Link from "next/link";
import { ArrowDown, Rocket } from "lucide-react";
import { formatLessonId, getLessonById } from "@/features/probability/utils/lessonHelpers";
import { RichText } from "../../phase02/components/RichText";
import { PHASE16_NEXT, PHASE16_RELATION } from "../types";

interface RelationNav16Props {
  lessonId: number;
}

const METHOD_GUIDE: [string, string, string][] = [
  ["一个数值变量的均值 vs 标准值", "单样本 z / t 检验", "81"],
  ["两个独立组的均值", "Welch 双样本 t 检验", "82"],
  ["三个及以上组的均值", "单因素方差分析 + 事后比较", "83"],
  ["两个分类变量是否有关联", "卡方独立性检验（期望频数小时用精确检验）", "84"],
  ["两个数值变量的线性关系", "皮尔逊相关 + 显著性检验", "85"],
];

/** 页面底部：第 81—85 课知识链导航与方法选择表 */
export function RelationNav16({ lessonId }: RelationNav16Props) {
  const nextFirst = getLessonById(PHASE16_NEXT.id);
  return (
    <section id="relation" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-[#0F172A]">课程知识导航</h2>
      <p className="mt-1 text-sm leading-7 text-[#64748B]">
        按“数据类型 + 比较对象”选择检验方法：一个均值对标准值用单样本检验，两组均值用 Welch 双样本检验，三组及以上均值用方差分析，两个分类变量用卡方独立性检验，两个数值变量用相关分析。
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
                <td className="px-3 py-2 font-medium text-[#0F172A]">{m}</td>
                <td className="px-3 py-2 text-[#2563EB]">第 {id} 课</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ol className="mt-4 space-y-1">
        {PHASE16_RELATION.map((item, index) => {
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
              {index < PHASE16_RELATION.length - 1 ? (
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
          接下来：{PHASE16_NEXT.title}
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
