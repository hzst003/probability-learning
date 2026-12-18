import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { formatLessonId, getLessonById } from "@/features/probability/utils/lessonHelpers";
import { RichText } from "../../phase02/components/RichText";
import { PHASE19_RELATION } from "../types";

interface RelationNav19Props {
  lessonId: number;
}

const METHOD_GUIDE: [string, string, string][] = [
  ["拿到新证据后修正原来的判断", "贝叶斯公式：后验 = 先验 × 似然 / 证据概率", "96"],
  ["衡量结果有多难预测", "信息熵 $H=-\\sum p_i\\log_2p_i$（bit）", "97"],
  ["多个风险叠加、公式难以直接计算", "蒙特卡洛模拟 + 独立性 / 条件概率规则", "98"],
  ["预测设备接下来是否会故障", "Kaplan–Meier + 指数 / 威布尔模型 + 条件故障概率", "99"],
  ["拿到一份真实数据，从头分析到结论", "估计与区间 → 条件概率 → 分布检验 → 贝叶斯 → 预测", "100"],
];

/** 页面底部：第 96—100 课知识链导航与方法选择表 */
export function RelationNav19({ lessonId }: RelationNav19Props) {
  return (
    <section id="relation" className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-[#0F172A]">课程知识导航</h2>
      <p className="mt-1 text-sm leading-7 text-[#64748B]">
        最后 5 课把前面学过的工具组合起来：先用贝叶斯公式更新判断、用信息熵衡量不确定性，再完成三个综合项目——风险模拟、故障预测和真实数据分析。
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
        {PHASE19_RELATION.map((item, index) => {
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
              {index < PHASE19_RELATION.length - 1 ? (
                <div className="flex justify-center py-1 text-[#94A3B8]" aria-hidden="true">
                  <ArrowDown className="h-5 w-5" />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
