"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ErrorBar,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RotateCcw } from "lucide-react";
import { NumberField } from "../../phase07/components/NumberField";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { fmt, fmtPercent, niceAxis, roundTo } from "../../phase08/utils/stats";
import {
  DEFAULT_PLANS,
  DEFAULT_PRICE,
  FOCUS_WEIGHT,
  GOAL_LABEL,
  OTHER_WEIGHT,
  type Goal,
  type PlanParams,
  type PlanResult,
  bestIndex,
  evaluatePlan,
  gaussian,
  scorePlans,
} from "../utils/moments";

const COLORS = ["#2563EB", "#0D9488", "#7C3AED"];
const GOALS: Goal[] = ["output", "stability", "profit", "cost"];
const METRIC_LABEL = { output: "预计总产量", stability: "稳定性（相对波动）", profit: "净收益期望", cost: "生产成本" } as const;

function clonePlans(): PlanParams[] {
  return DEFAULT_PLANS.map((p) => ({ ...p }));
}

function rank(values: readonly number[], index: number, higherIsBetter: boolean): number {
  return 1 + values.filter((v) => (higherIsBetter ? v > values[index] + 1e-9 : v < values[index] - 1e-9)).length;
}

/** 第 50 课：生产方案决策实验室 */
export function PlanDecisionLab() {
  const [plans, setPlans] = useState<PlanParams[]>(clonePlans);
  const [price, setPrice] = useState(DEFAULT_PRICE);
  const [goal, setGoal] = useState<Goal>("profit");

  function patch(index: number, change: Partial<PlanParams>) {
    setPlans((prev) => prev.map((p, i) => (i === index ? { ...p, ...change } : p)));
  }

  const results: PlanResult[] = useMemo(() => plans.map((p) => evaluatePlan(p, price)), [plans, price]);
  const board = useMemo(() => scorePlans(results, goal), [results, goal]);

  const bestOutput = bestIndex(results.map((r) => r.expectedOutput), true);
  const bestStable = bestIndex(results.map((r) => r.sdTotal), false);
  const bestProfit = bestIndex(results.map((r) => r.netProfit), true);
  const bestCost = bestIndex(results.map((r) => r.totalCost), false);
  const marks = (i: number): string[] => {
    const tags: string[] = [];
    if (i === bestOutput) tags.push("最高平均产量");
    if (i === bestStable) tags.push("最低波动");
    if (i === bestProfit) tags.push("最高净收益");
    if (i === bestCost) tags.push("最低成本");
    return tags;
  };

  const winner = board.order[0];
  const second = board.order[1];
  const outputs = results.map((r) => r.expectedOutput);
  const cvs = results.map((r) => r.cv);
  const nets = results.map((r) => r.netProfit);
  const costs = results.map((r) => r.totalCost);

  // 图 1：总产量 ± σ
  const barData = results.map((r, i) => ({ name: plans[i].name, mean: r.expectedOutput, err: r.sdTotal }));
  const lowAll = Math.min(...results.map((r) => r.expectedOutput - r.sdTotal), 0);
  const highAll = Math.max(...results.map((r) => r.expectedOutput + r.sdTotal), 1);
  const barAxis = niceAxis(Math.min(0, lowAll), highAll * 1.05, 6);

  // 图 2：总产量的近似分布曲线
  const curveLo = Math.min(...results.map((r) => r.expectedOutput - 3.5 * r.sdTotal));
  const curveHi = Math.max(...results.map((r) => r.expectedOutput + 3.5 * r.sdTotal));
  const curveSteps = 120;
  const curve = Array.from({ length: curveSteps + 1 }, (_, k) => {
    const x = curveLo + ((curveHi - curveLo) * k) / curveSteps;
    const row: Record<string, number> = { x };
    results.forEach((r, i) => {
      row[`p${i}`] = r.sdTotal > 1e-9 ? gaussian(x, r.expectedOutput, r.sdTotal) : 0;
    });
    return row;
  });
  const curveAxis = niceAxis(curveLo, curveHi, 6);

  // 图 3：成本与净收益
  const moneyData = results.map((r, i) => ({ name: plans[i].name, cost: r.totalCost, revenue: r.revenue, net: r.netProfit }));

  // 图 4：加权得分构成
  const scoreData = plans.map((p, i) => ({
    name: p.name,
    产量: board.weights.output * board.scores[i].output,
    稳定: board.weights.stability * board.scores[i].stability,
    收益: board.weights.profit * board.scores[i].profit,
    成本: board.weights.cost * board.scores[i].cost,
  }));

  // 推荐理由（全部由公开的指标与公式得出）
  const reasons: string[] = [];
  reasons.push(
    `所选目标“${GOAL_LABEL[goal]}”的权重为 ${fmtPercent(FOCUS_WEIGHT, 0)}，其余三项各 ${fmtPercent(OTHER_WEIGHT, 0)}。${plans[winner].name} 的加权总分 ${fmt(board.scores[winner].total, 3)} 最高${second !== undefined ? `，第二名 ${plans[second].name} 为 ${fmt(board.scores[second].total, 3)}` : ""}。`,
  );
  reasons.push(
    `${plans[winner].name} 的各项排名：预计总产量 ${fmt(outputs[winner], 0)} 件（第 ${rank(outputs, winner, true)} 名），相对波动 ${fmtPercent(cvs[winner], 2)}（第 ${rank(cvs, winner, false)} 名，越低越稳），净收益期望 ${fmt(nets[winner], 0)} 元（第 ${rank(nets, winner, true)} 名），生产成本 ${fmt(costs[winner], 0)} 元（第 ${rank(costs, winner, false)} 名，越低越好）。`,
  );
  const tradeoffs: string[] = [];
  if (winner !== bestOutput) tradeoffs.push(`比最高产量的 ${plans[bestOutput].name} 少产 ${fmt(outputs[bestOutput] - outputs[winner], 0)} 件`);
  if (winner !== bestProfit) tradeoffs.push(`比最高净收益的 ${plans[bestProfit].name} 少赚 ${fmt(nets[bestProfit] - nets[winner], 0)} 元`);
  if (winner !== bestCost) tradeoffs.push(`比最低成本的 ${plans[bestCost].name} 多花 ${fmt(costs[winner] - costs[bestCost], 0)} 元`);
  if (winner !== bestStable) tradeoffs.push(`总产量的标准差比最稳的 ${plans[bestStable].name} 大 ${fmt(results[winner].sdTotal - results[bestStable].sdTotal, 1)} 件`);
  reasons.push(tradeoffs.length > 0 ? `权衡：${plans[winner].name} ${tradeoffs.join("；")}。没有一个方案在四个方面同时最好，这就是稳定性、收益、成本和质量之间的取舍。` : `${plans[winner].name} 在四项指标上都是最优，不存在取舍（在当前参数下很少见）。`);

  const crossNote = results.some((r) => r.covariance !== 0) ? "已把两台设备之间的协方差计入总方差。" : "";

  return (
    <div className="space-y-6 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <NumberField label="合格品销售单价" value={price} min={1} max={500} unit="元/件" onCommit={setPrice} rangeMessage="请输入 1~500 的数" hint="不合格品按 0 元处理；三个方案使用同一个单价。" />
          <ActionButton
            onClick={() => {
              setPlans(clonePlans());
              setPrice(DEFAULT_PRICE);
              setGoal("profit");
            }}
          >
            <RotateCcw className="h-4 w-4" />
            恢复默认参数
          </ActionButton>
        </div>
        <div className="rounded-xl border border-[#BFDBFE] bg-white p-3 text-sm leading-7 text-[#334155]">
          <p className="font-semibold text-[#1D4ED8]">模型说明（每个方案都有两台相同的设备同时工作）</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs leading-6 text-[#475569]">
            <li>每台设备每小时的产量是随机变量：平均 μ 件/小时，标准差 σ 件/小时；两台设备同一小时的产量相关系数为 ρ（协方差 = ρσ²）。</li>
            <li>每小时合并产量的方差 = Var(X₁)+Var(X₂)+2Cov(X₁,X₂)；各个小时之间视为相互独立，因此运行 h 小时的总产量方差 = h × 每小时合并方差。</li>
            <li>净收益期望 = （单价×合格率 − 单位成本）×预计总产量；合格率按“期望比例”处理，不另算合格数的随机波动，净收益标准差 ≈ |单件期望利润| × 总产量标准差。</li>
          </ul>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((p, i) => (
          <div key={i} className="space-y-3 rounded-xl border bg-white p-3" style={{ borderColor: COLORS[i] }}>
            <p className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
              <span className="inline-block h-3 w-3 rounded-full" style={{ background: COLORS[i] }} />
              {p.name}
              {marks(i).map((tag) => (
                <span key={tag} className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
                  {tag}
                </span>
              ))}
            </p>
            <SliderField label="每台设备平均产量 μ" value={p.meanPerHour} min={20} max={200} step={1} format={(v) => `${v} 件/小时`} onChange={(v) => patch(i, { meanPerHour: v })} />
            <SliderField label="产量标准差 σ（波动）" value={p.sdPerHour} min={0} max={60} step={1} format={(v) => `${v} 件/小时`} onChange={(v) => patch(i, { sdPerHour: v })} />
            <SliderField label="设备运行时间 h（工作时间）" value={p.hours} min={1} max={24} step={1} format={(v) => `${v} 小时`} onChange={(v) => patch(i, { hours: v })} />
            <SliderField label="单位生产成本" value={p.unitCost} min={5} max={35} step={0.5} format={(v) => `${fmt(v, 1)} 元/件`} onChange={(v) => patch(i, { unitCost: v })} />
            <SliderField label="产品合格率" value={roundTo(p.passRate * 100, 1)} min={80} max={100} step={0.5} format={(v) => `${fmt(v, 1)}%`} onChange={(v) => patch(i, { passRate: roundTo(v / 100, 4) })} />
            <SliderField label="两台设备的相关系数 ρ" value={p.rho} min={-1} max={1} step={0.05} format={(v) => fmt(v, 2)} onChange={(v) => patch(i, { rho: roundTo(v, 2) })} hint="正相关：两台设备同时多产或少产，总波动变大；负相关：互相抵消。" />
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="最高平均产量方案" tone="blue" value={plans[bestOutput].name} hint={`${fmt(outputs[bestOutput], 0)} 件`} />
        <StatCard label="最低波动方案（σ 最小）" tone="orange" value={plans[bestStable].name} hint={`σ = ${fmt(results[bestStable].sdTotal, 1)} 件`} />
        <StatCard label="最高净收益方案" tone="green" value={plans[bestProfit].name} hint={`${fmt(nets[bestProfit], 0)} 元`} />
        <StatCard label="最低生产成本方案" tone="slate" value={plans[bestCost].name} hint={`${fmt(costs[bestCost], 0)} 元`} />
      </div>
      <Notice tone="orange">
        “波动最小”不等于“最好”：波动最小的方案往往产量也最低。请同时看下面的收益、成本和合格率，再由经营目标决定取舍。{crossNote}
      </Notice>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#0F172A]">方案比较面板（全部由上面的参数实时计算）</p>
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full min-w-[640px] text-right text-sm tabular-nums">
            <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
              <tr>
                <th className="px-3 py-2 text-left">指标</th>
                {plans.map((p, i) => (
                  <th key={i} className="px-3 py-2" style={{ color: COLORS[i] }}>
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["section", "投入参数"],
                  ["平均产量 μ（件/小时/台）", (_: PlanResult, p: PlanParams) => fmt(p.meanPerHour, 0)],
                  ["产量标准差 σ（件/小时/台）", (_: PlanResult, p: PlanParams) => fmt(p.sdPerHour, 0)],
                  ["运行时间 h（小时）", (_: PlanResult, p: PlanParams) => fmt(p.hours, 0)],
                  ["单位生产成本（元/件）", (_: PlanResult, p: PlanParams) => fmt(p.unitCost, 1)],
                  ["合格率", (_: PlanResult, p: PlanParams) => fmtPercent(p.passRate, 1)],
                  ["section", "两台设备之间的关系"],
                  ["相关系数 ρ", (_: PlanResult, p: PlanParams) => fmt(p.rho, 2)],
                  ["协方差 Cov = ρσ²（件²）", (r: PlanResult) => fmt(r.covariance, 1)],
                  ["每小时合并产量方差（含 2Cov，件²）", (r: PlanResult) => fmt(r.varHourCombined, 1)],
                  ["（错误做法）忽略协方差的方差（件²）", (r: PlanResult) => fmt(r.varHourNaive, 1)],
                  ["section", "总量与风险"],
                  ["预计总产量 E(T)（件）", (r: PlanResult) => fmt(r.expectedOutput, 1)],
                  ["总体方差 Var(T)（件²）", (r: PlanResult) => fmt(r.varTotal, 1)],
                  ["总体标准差 σ(T)（件）", (r: PlanResult) => fmt(r.sdTotal, 2)],
                  ["相对波动 σ(T)/E(T)", (r: PlanResult) => fmtPercent(r.cv, 2)],
                  ["section", "质量、成本与收益"],
                  ["合格品数量期望（件）", (r: PlanResult) => fmt(r.expectedGood, 1)],
                  ["预计总收益（元）", (r: PlanResult) => fmt(r.revenue, 0)],
                  ["预计生产成本（元）", (r: PlanResult) => fmt(r.totalCost, 0)],
                  ["净收益期望（元）", (r: PlanResult) => fmt(r.netProfit, 0)],
                  ["净收益标准差 ≈（元）", (r: PlanResult) => fmt(r.netSd, 0)],
                ] as const
              ).map((row, rowIndex) => {
                if (row[0] === "section") {
                  return (
                    <tr key={rowIndex} className="bg-[#F1F5F9] text-left text-xs font-semibold text-[#475569]">
                      <td className="px-3 py-1.5" colSpan={plans.length + 1}>
                        {row[1] as string}
                      </td>
                    </tr>
                  );
                }
                const fn = row[1] as (r: PlanResult, p: PlanParams) => string;
                const label = row[0] as string;
                const highlight = label.startsWith("预计总产量") ? bestOutput : label.startsWith("总体标准差") ? bestStable : label.startsWith("净收益期望") ? bestProfit : label.startsWith("预计生产成本") ? bestCost : -1;
                return (
                  <tr key={rowIndex} className="border-t border-[#F1F5F9]">
                    <td className="px-3 py-1.5 text-left text-[#334155]">{label}</td>
                    {plans.map((p, i) => (
                      <td key={i} className={`px-3 py-1.5 ${highlight === i ? "bg-[#DCFCE7] font-semibold text-[#166534]" : ""}`}>
                        {fn(results[i], p)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[#64748B]">绿色底色：该指标上表现最好的方案（产量最高、σ 最小、净收益最高、成本最低）。每个方案内的 Var(T)=h×每小时合并方差，σ(T)=√Var(T)。</p>
      </div>

      <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-4">
        <p className="text-sm font-semibold text-[#0F172A]">综合决策实验：选择经营目标（推荐逻辑完全公开，没有随机成分）</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="经营目标">
          {GOALS.map((g) => (
            <Chip key={g} active={goal === g} onClick={() => setGoal(g)}>
              {GOAL_LABEL[g]}
            </Chip>
          ))}
        </div>
        <div className="space-y-1 rounded-lg bg-[#F8FAFC] p-3 text-xs leading-6 text-[#475569]">
          <p className="font-semibold text-[#0F172A]">推荐规则（三步）：</p>
          <p>1. 对 4 个指标分别做 min–max 归一化，得到 0~1 的得分：得分 = (指标 − 最差值) ÷ (最好值 − 最差值)；所有方案相等时都得 1。</p>
          <p>
            2. 四个指标：<b>预计总产量</b>（越大越好）、<b>稳定性</b>（用相对波动 σ(T)/E(T)，越小越好；用相对值是为了避免“产量小所以标准差小”的误判）、<b>净收益期望</b>（越大越好）、<b>生产成本</b>（越小越好）。
          </p>
          <p>
            3. 加权求和：总分 = Σ 权重 × 得分。当前权重：
            {GOALS.map((g) => ` ${METRIC_LABEL[g]} ${fmtPercent(board.weights[g], 0)}`).join("，")}。
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full min-w-[560px] text-right text-sm tabular-nums">
            <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
              <tr>
                <th className="px-3 py-2 text-left">方案</th>
                <th className="px-3 py-2">产量得分</th>
                <th className="px-3 py-2">稳定得分</th>
                <th className="px-3 py-2">收益得分</th>
                <th className="px-3 py-2">成本得分</th>
                <th className="px-3 py-2">加权总分</th>
                <th className="px-3 py-2">名次</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p, i) => (
                <tr key={i} className={`border-t border-[#F1F5F9] ${i === winner ? "bg-[#F0FDF4] font-semibold" : ""}`}>
                  <td className="px-3 py-1.5 text-left" style={{ color: COLORS[i] }}>
                    {p.name}
                    {i === winner ? "（推荐）" : ""}
                  </td>
                  <td className="px-3 py-1.5">{fmt(board.scores[i].output, 3)}</td>
                  <td className="px-3 py-1.5">{fmt(board.scores[i].stability, 3)}</td>
                  <td className="px-3 py-1.5">{fmt(board.scores[i].profit, 3)}</td>
                  <td className="px-3 py-1.5">{fmt(board.scores[i].cost, 3)}</td>
                  <td className="px-3 py-1.5">{fmt(board.scores[i].total, 3)}</td>
                  <td className="px-3 py-1.5">{board.order.indexOf(i) + 1}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Notice tone="green">
          <span className="font-semibold">推荐：{plans[winner].name}（{GOAL_LABEL[goal]}）。</span>
        </Notice>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-7 text-[#334155]">
          {reasons.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
        <p className="text-xs leading-5 text-[#64748B]">
          这只是帮助理解的简化模型：权重由经营目标决定，并且 min–max 归一化只在这三个方案之间比较。实际决策还需要考虑设备投资、风险承受能力和市场需求。
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">① 预计总产量与 ±1 个标准差（误差线）</p>
          <div role="img" aria-label="三个方案的预计总产量及一个标准差误差线" className="w-full">
            <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
              <BarChart data={barData} margin={{ top: 14, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis domain={barAxis.domain} ticks={barAxis.ticks} tick={{ fontSize: 11, fill: "#475569" }} width={56} tickFormatter={(v: number) => fmt(v, 0)} label={{ value: "总产量（件）", angle: -90, position: "insideLeft", offset: 6, fontSize: 12, fill: "#64748B" }} />
                <Tooltip formatter={(value, name) => [`${fmt(Number(value), 1)} 件`, String(name)]} />
                <Bar dataKey="mean" name="预计总产量 E(T)" fill="#2563EB" isAnimationActive={false} radius={[3, 3, 0, 0]} maxBarSize={80}>
                  <ErrorBar dataKey="err" width={8} stroke="#F97316" strokeWidth={2} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-[#64748B]">橙色误差线长度 = 总产量标准差 σ(T)。方案 A 的柱子最高，但误差线也最长。</p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">② 总产量的近似分布曲线（总和近似正态）</p>
          <div role="img" aria-label="三个方案总产量的近似正态分布曲线" className="w-full">
            <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
              <LineChart data={curve} margin={{ top: 14, right: 16, bottom: 24, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="x" type="number" domain={curveAxis.domain} ticks={curveAxis.ticks} tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={(v: number) => fmt(v, 0)} label={{ value: "总产量（件）", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={52} tickFormatter={(v: number) => fmt(v, 3)} label={{ value: "概率密度", angle: -90, position: "insideLeft", offset: 6, fontSize: 12, fill: "#64748B" }} />
                <Tooltip formatter={(value, name) => [fmt(Number(value), 4), String(name)]} labelFormatter={(label) => `总产量 ${fmt(Number(label), 0)} 件`} />
                <Legend verticalAlign="top" height={26} />
                {plans.map((p, i) => (
                  <Line key={i} dataKey={`p${i}`} name={p.name} type="monotone" stroke={COLORS[i]} strokeWidth={2.2} dot={false} isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-[#64748B]">曲线越“矮胖”，总产量波动越大；越“高瘦”越稳定。图形中心位置就是预计总产量。</p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">③ 预计总收益、生产成本与净收益期望</p>
          <div role="img" aria-label="三个方案的预计收益成本与净收益对比" className="w-full">
            <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
              <BarChart data={moneyData} margin={{ top: 14, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={64} tickFormatter={(v: number) => fmt(v, 0)} label={{ value: "金额（元）", angle: -90, position: "insideLeft", offset: 6, fontSize: 12, fill: "#64748B" }} />
                <Tooltip formatter={(value, name) => [`${fmt(Number(value), 0)} 元`, String(name)]} cursor={{ fill: "#EFF6FF" }} />
                <Legend verticalAlign="top" height={26} />
                <Bar dataKey="revenue" name="预计总收益" fill="#2563EB" isAnimationActive={false} radius={[3, 3, 0, 0]} />
                <Bar dataKey="cost" name="生产成本" fill="#F97316" isAnimationActive={false} radius={[3, 3, 0, 0]} />
                <Bar dataKey="net" name="净收益期望" fill="#16A34A" isAnimationActive={false} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">④ 加权总分的构成（{GOAL_LABEL[goal]}）</p>
          <div role="img" aria-label="三个方案加权总分的构成堆叠柱状图" className="w-full">
            <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
              <BarChart data={scoreData} margin={{ top: 14, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: "#475569" }} width={44} tickFormatter={(v: number) => fmt(v, 1)} label={{ value: "加权得分", angle: -90, position: "insideLeft", offset: 12, fontSize: 12, fill: "#64748B" }} />
                <Tooltip formatter={(value, name) => [fmt(Number(value), 3), String(name)]} cursor={{ fill: "#EFF6FF" }} />
                <Legend verticalAlign="top" height={26} />
                <Bar dataKey="产量" stackId="s" fill="#2563EB" isAnimationActive={false} />
                <Bar dataKey="稳定" stackId="s" fill="#F97316" isAnimationActive={false} />
                <Bar dataKey="收益" stackId="s" fill="#16A34A" isAnimationActive={false} />
                <Bar dataKey="成本" stackId="s" fill="#64748B" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-[#64748B]">柱子总高度 = 加权总分；每一段 = 权重 × 该项得分，推荐方案就是总分最高的那根柱子。</p>
        </div>
      </div>
    </div>
  );
}
