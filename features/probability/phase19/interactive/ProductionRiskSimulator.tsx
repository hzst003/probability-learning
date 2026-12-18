"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, Play, Repeat, RotateCcw } from "lucide-react";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { LabeledNum } from "../../phase17/components/NumInput";
import { AXIS_TICK, COLORS, ChartBox, ErrorList, PlaybackBar, SPEEDS, fmtNum, fmtPercent, usePlayback } from "../../phase18/components/LabKit";
import { PercentField } from "../components/PercentField";
import { downloadText, toCsvText } from "../utils/csv";
import {
  DAY_CSV_HEADERS,
  DEFAULT_RISK,
  dayRowsToCsv,
  defectProbability,
  histogram,
  quantile,
  repeatPeriods,
  riskTheory,
  simulatePeriod,
  summarize,
  validateRiskParams,
  type DayResult,
  type RiskParams,
} from "../utils/production-risk";

const money = (v: number) => (Number.isFinite(v) ? `${Math.round(v).toLocaleString("zh-CN")} 元` : "—");
const num = (v: number, d = 1) => fmtNum(v, d);

function FlowDiagram({ p }: { p: RiskParams }) {
  const box = (x: number, y: number, w: number, title: string, sub: string, color: string) => (
    <g>
      <rect x={x} y={y} width={w} height={46} rx={8} fill="white" stroke={color} strokeWidth={1.5} />
      <text x={x + w / 2} y={y + 19} textAnchor="middle" fontSize={12} fontWeight={600} fill="#0F172A">
        {title}
      </text>
      <text x={x + w / 2} y={y + 36} textAnchor="middle" fontSize={10.5} fill="#475569">
        {sub}
      </text>
    </g>
  );
  const arrow = (x1: number, y1: number, x2: number, y2: number, label?: string) => (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94A3B8" strokeWidth={1.5} markerEnd="url(#arr98)" />
      {label ? (
        <text x={(x1 + x2) / 2 + 4} y={(y1 + y2) / 2 - 4} fontSize={10} fill="#64748B">
          {label}
        </text>
      ) : null}
    </g>
  );
  return (
    <svg viewBox="0 0 760 200" className="h-auto w-full" role="img" aria-label="生产风险事件依赖关系">
      <defs>
        <marker id="arr98" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill="#94A3B8" />
        </marker>
      </defs>
      {box(10, 10, 170, "原材料批次（每天）", `P(异常) = ${fmtPercent(p.pRaw, 1)}`, COLORS.orange)}
      {box(10, 130, 170, "设备（每小时）", `P(故障) = ${fmtPercent(p.pFail, 2)}，各小时独立`, COLORS.red)}
      {box(260, 10, 200, "产品加工缺陷（条件概率）", `正常料 ${fmtPercent(defectProbability(p, false), 1)}｜异常料 ${fmtPercent(defectProbability(p, true), 1)}`, COLORS.blue)}
      {box(260, 130, 200, "停机维修 → 减产", `每次停机 ${p.repairHours} 小时`, COLORS.red)}
      {box(540, 10, 210, "缺陷品处理", `返工 ${fmtPercent(p.pRework, 0)}｜直接报废 ${fmtPercent(1 - p.pRework, 0)}`, COLORS.purple)}
      {box(540, 130, 210, "返工结果", `返工后仍报废 ${fmtPercent(p.pScrapAfterRework, 0)}`, COLORS.purple)}
      {arrow(180, 33, 258, 33, "影响缺陷率")}
      {arrow(180, 153, 258, 153)}
      {arrow(360, 128, 360, 58, "产量")}
      {arrow(460, 33, 538, 33)}
      {arrow(645, 56, 645, 128)}
      <text x={190} y={100} fontSize={10.5} fill="#64748B">
        原材料与设备故障：假设相互独立
      </text>
    </svg>
  );
}

/** 第 98 课：生产风险模拟器 */
export function ProductionRiskSimulator() {
  const [params, setParams] = useState<RiskParams>(DEFAULT_RISK);
  const [run, setRun] = useState<{ params: RiskParams; seed: number; rows: DayResult[] }>(() => ({ params: DEFAULT_RISK, seed: 98, rows: simulatePeriod(DEFAULT_RISK, createRng(98)) }));
  const [speed, setSpeed] = useState(1);
  const [reps, setReps] = useState(200);
  const [budget, setBudget] = useState(60000);
  const [repeat, setRepeat] = useState<{ params: RiskParams; losses: number[] } | null>(null);

  const errors = validateRiskParams(params);
  const set = (patch: Partial<RiskParams>) => setParams((p) => ({ ...p, ...patch }));
  const dirty = JSON.stringify(params) !== JSON.stringify(run.params);
  const play = usePlayback(run.rows.length, SPEEDS[speed].seconds);
  const shown = play.finished ? run.rows.length : Math.max(1, Math.ceil(play.position));
  const rows = run.rows.slice(0, shown);
  const P = run.params;
  const s = summarize(P, rows);
  const th = riskTheory(P);
  const thNow = riskTheory(params);

  const start = () => {
    if (errors.length) return;
    const seed = randomSeed();
    setRun({ params, seed, rows: simulatePeriod(params, createRng(seed)) });
    play.restart();
  };
  const doRepeat = () => {
    if (errors.length) return;
    setRepeat({ params, losses: repeatPeriods(params, reps, createRng(randomSeed())) });
  };

  const daily = rows.map((r, i) => ({
    day: r.day,
    维修: r.repairCost,
    返工: r.reworkCost,
    报废: r.scrapCost,
    停机: r.downtimeCost,
    cum: rows.slice(0, i + 1).reduce((acc, x) => acc + x.riskLoss, 0),
    good: r.good,
    delayed: r.delayed ? r.good : null,
    raw: r.rawAbnormal ? r.good : null,
  }));
  const perDay = (v: number) => (s.days ? v / s.days : Number.NaN);
  const compareRows: [string, number, number, number][] = [
    ["原材料异常天数比例", s.days ? s.rawDays / s.days : Number.NaN, P.pRaw, 4],
    ["每天故障次数", perDay(s.failures), th.expFailures, 3],
    ["至少一次故障的天数比例", s.days ? s.failureDays / s.days : Number.NaN, th.pFailureDay, 4],
    ["每天停机小时", perDay(s.downtime), th.expDowntime, 3],
    ["每天实际产量", perDay(s.produced), th.expProduced, 1],
    ["缺陷率（全概率公式）", s.defectRate, th.pDefectAvg, 4],
    ["每天返工件数", perDay(s.reworked), th.expReworked, 2],
    ["每天报废件数", perDay(s.scrapped), th.expScrapped, 2],
    ["每天风险损失（元）", perDay(s.riskLoss), th.expDailyRiskLoss, 0],
  ];

  const losses = repeat?.losses ?? [];
  const hist = histogram(losses, 24).map((b) => ({ mid: Math.round(b.mid), count: b.count, label: `${Math.round(b.x0).toLocaleString()}～${Math.round(b.x1).toLocaleString()}` }));
  const meanLoss = losses.length ? losses.reduce((a, b) => a + b, 0) / losses.length : Number.NaN;
  const sdLoss = losses.length > 1 ? Math.sqrt(losses.reduce((a, b) => a + (b - meanLoss) ** 2, 0) / (losses.length - 1)) : Number.NaN;
  const q95 = quantile(losses, 0.95);
  const pOver = losses.length ? losses.filter((l) => l > budget).length / losses.length : Number.NaN;
  const repTheory = repeat ? riskTheory(repeat.params).expDailyRiskLoss * repeat.params.days : Number.NaN;

  const exportCsv = () => downloadText(`生产风险模拟_种子${run.seed}.csv`, toCsvText(DAY_CSV_HEADERS, dayRowsToCsv(run.rows)));
  const exportRepeat = () => repeat && downloadText("重复模拟_周期风险损失.csv", toCsvText(["第几次模拟", "周期风险损失（元）"], repeat.losses.map((l, i) => [i + 1, l])));

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">① 生产规模</p>
          <LabeledNum label="每天计划生产数量" unit="件" value={params.unitsPerDay} onCommit={(v) => set({ unitsPerDay: Math.round(v) })} step={100} min={1} max={20000} />
          <LabeledNum label="模拟生产天数" unit="天" value={params.days} onCommit={(v) => set({ days: Math.round(v) })} step={1} min={1} max={365} />
          <LabeledNum label="每天运行小时数" unit="小时" value={params.hoursPerDay} onCommit={(v) => set({ hoursPerDay: Math.round(v) })} step={1} min={1} max={24} />
          <LabeledNum label="每次故障停机维修" unit="小时" value={params.repairHours} onCommit={(v) => set({ repairHours: v })} step={0.5} min={0} max={24} />
          <PercentField label="交付达标线（合格产量 / 计划）" value={params.deliveryTarget} onChange={(v) => set({ deliveryTarget: v })} min={0.5} max={1} step={0.01} hint="低于此比例的日子记为“生产延迟”" />
        </div>
        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">② 风险参数</p>
          <PercentField label="原材料批次不合格概率（每天）" value={params.pRaw} onChange={(v) => set({ pRaw: v })} max={0.5} step={0.005} />
          <PercentField label="机器故障概率（每运行 1 小时）" value={params.pFail} onChange={(v) => set({ pFail: v })} max={0.1} step={0.001} />
          <PercentField label="产品加工缺陷概率（原材料正常时）" value={params.pDefect} onChange={(v) => set({ pDefect: v })} max={0.2} step={0.001} />
          <LabeledNum label="原材料异常时缺陷概率放大倍数" unit="倍" value={params.rawMultiplier} onCommit={(v) => set({ rawMultiplier: v })} step={0.5} min={1} max={50} />
          <PercentField label="返工概率 P(可返工 | 缺陷)" value={params.pRework} onChange={(v) => set({ pRework: v })} />
          <PercentField label="报废概率 P(返工后仍报废 | 返工)" value={params.pScrapAfterRework} onChange={(v) => set({ pScrapAfterRework: v })} hint="不可返工的缺陷品直接报废" />
        </div>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">③ 成本参数</p>
          <LabeledNum label="单件生产成本" unit="元" value={params.unitCost} onCommit={(v) => set({ unitCost: v })} step={5} min={0} />
          <LabeledNum label="单次维修成本" unit="元" value={params.repairCost} onCommit={(v) => set({ repairCost: v })} step={100} min={0} />
          <LabeledNum label="单件返工成本" unit="元" value={params.reworkCost} onCommit={(v) => set({ reworkCost: v })} step={1} min={0} />
          <LabeledNum label="单件报废损失" unit="元" value={params.scrapLoss} onCommit={(v) => set({ scrapLoss: v })} step={5} min={0} />
          <LabeledNum label="停机每小时损失" unit="元" value={params.downtimeLossPerHour} onCommit={(v) => set({ downtimeLossPerHour: v })} step={100} min={0} />
        </div>
      </div>

      <ErrorList errors={errors} />

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">事件之间的依赖关系（按当前参数）</p>
        <FlowDiagram p={params} />
        <div className="grid gap-2 text-xs leading-6 text-[#475569] sm:grid-cols-2">
          <p>
            一天内至少发生一种风险事件（原材料异常或设备故障）的概率 = 1 − (1 − {fmtNum(params.pRaw, 3)}) × (1 − {fmtNum(thNow.pFailureDay, 4)}) = <b className="text-[#1D4ED8]">{fmtPercent(thNow.pAnyEventDay, 2)}</b>
          </p>
          <p>
            错误做法——把两个概率直接相加：{fmtNum(params.pRaw, 3)} + {fmtNum(thNow.pFailureDay, 4)} = <b className="text-[#DC2626]">{fmtPercent(thNow.naiveSum, 2)}</b>（重复计算了“两件事同时发生”的情况）
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ActionButton variant="primary" onClick={start} disabled={errors.length > 0}>
          <Play className="h-4 w-4" />
          开始模拟（新随机数）
        </ActionButton>
        <ActionButton
          onClick={() => {
            setParams(DEFAULT_RISK);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复默认参数
        </ActionButton>
        <ActionButton onClick={exportCsv}>
          <Download className="h-4 w-4" />
          导出每日结果 CSV
        </ActionButton>
        <span className="text-xs text-[#64748B]">随机种子 {run.seed}</span>
      </div>
      {dirty ? <Notice tone="orange">参数已修改：下面的结果仍是上一次模拟的。点击“开始模拟”按新参数重新运行。</Notice> : null}

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <PlaybackBar running={play.running} finished={play.finished} onStart={play.start} onPause={play.pause} onRestart={play.restart} speed={speed} onSpeed={setSpeed} startLabel="逐天回放" extra={<span className="text-xs text-[#64748B]">已显示第 1～{shown} 天 / 共 {run.rows.length} 天</span>} />
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6">
          <StatCard label="风险损失合计" value={money(s.riskLoss)} tone="red" hint="维修 + 返工 + 报废 + 停机" />
          <StatCard label="总成本（含正常生产）" value={money(s.totalCost)} />
          <StatCard label="合格产量 / 计划" value={`${s.good.toLocaleString()} / ${s.planned.toLocaleString()}`} tone="green" hint={fmtPercent(s.planned ? s.good / s.planned : Number.NaN, 2)} />
          <StatCard label="设备故障" value={`${s.failures} 次`} tone="orange" hint={`停机 ${num(s.downtime, 1)} 小时`} />
          <StatCard label="原材料异常天数" value={`${s.rawDays} 天`} tone="orange" />
          <StatCard label="生产延迟天数" value={`${s.delayedDays} 天`} tone="red" hint={`合格产量 < 计划 × ${fmtPercent(P.deliveryTarget, 0)}`} />
          <StatCard label="缺陷 / 返工 / 报废" value={`${s.defects} / ${s.reworked} / ${s.scrapped}`} />
          <StatCard label="观察缺陷率" value={fmtPercent(s.defectRate, 2)} tone="blue" hint={`理论 ${fmtPercent(th.pDefectAvg, 2)}`} />
          <StatCard label="异常料日的缺陷率" value={fmtPercent(s.defectRateRaw, 2)} hint={`理论 ${fmtPercent(defectProbability(P, true), 2)}`} />
          <StatCard label="正常料日的缺陷率" value={fmtPercent(s.defectRateNormal, 2)} hint={`理论 ${fmtPercent(defectProbability(P, false), 2)}`} />
          <StatCard label="单日最大风险损失" value={money(s.maxDailyLoss)} />
          <StatCard label="平均每天风险损失" value={money(perDay(s.riskLoss))} hint={`理论期望 ${money(th.expDailyRiskLoss)}`} />
        </div>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <ChartBox title="每天的风险损失构成（元）" note="一根柱子 = 一天。高柱子通常对应设备故障（维修 + 停机）或原材料异常（报废增多）的日子。">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ top: 8, right: 8, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip formatter={(v) => money(Number(v))} labelFormatter={(l) => `第 ${l} 天`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="维修" stackId="a" fill={COLORS.red} isAnimationActive={false} />
                <Bar dataKey="停机" stackId="a" fill={COLORS.orange} isAnimationActive={false} />
                <Bar dataKey="返工" stackId="a" fill={COLORS.blue} isAnimationActive={false} />
                <Bar dataKey="报废" stackId="a" fill={COLORS.purple} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
          <ChartBox title="累计风险损失 vs 理论期望（元）" note="蓝线 = 本次模拟的累计损失；灰色虚线 = 每天理论期望损失 × 天数。随机波动让蓝线围绕虚线上下摆动。">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={daily.map((d) => ({ ...d, expect: th.expDailyRiskLoss * d.day }))} margin={{ top: 8, right: 12, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip formatter={(v) => money(Number(v))} labelFormatter={(l) => `第 ${l} 天`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line dataKey="cum" name="模拟累计损失" stroke={COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line dataKey="expect" name="理论期望累计" stroke={COLORS.slate} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartBox>
          <ChartBox title="每天合格产量（件）" note={`绿线 = 交付达标线 ${Math.round(P.unitsPerDay * P.deliveryTarget)} 件；红点 = 生产延迟日；橙点 = 原材料异常日。`}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={daily} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} domain={["auto", P.unitsPerDay]} />
                <Tooltip labelFormatter={(l) => `第 ${l} 天`} />
                <ReferenceLine y={P.unitsPerDay * P.deliveryTarget} stroke={COLORS.green} strokeDasharray="4 4" />
                <Line dataKey="good" name="合格产量" stroke={COLORS.blue} strokeWidth={1.5} dot={false} isAnimationActive={false} />
                <Line dataKey="delayed" name="延迟日" stroke="none" dot={{ r: 4, fill: COLORS.red }} isAnimationActive={false} />
                <Line dataKey="raw" name="原材料异常日" stroke="none" dot={{ r: 3, fill: COLORS.orange }} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartBox>
          <div className="min-w-0 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">模拟结果 vs 概率论计算（每天平均）</p>
            <table className="w-full min-w-[360px] text-xs tabular-nums">
              <thead className="text-[#64748B]">
                <tr>
                  <th className="px-1 py-1 text-left">指标</th>
                  <th className="px-1 py-1 text-right">本次模拟</th>
                  <th className="px-1 py-1 text-right">理论期望</th>
                </tr>
              </thead>
              <tbody>
                {compareRows.map(([name, sim, theory, d]) => (
                  <tr key={name} className="border-t border-[#F1F5F9]">
                    <td className="px-1 py-1">{name}</td>
                    <td className="px-1 py-1 text-right font-semibold">{fmtNum(sim, d)}</td>
                    <td className="px-1 py-1 text-right text-[#64748B]">{fmtNum(theory, d)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-xs leading-5 text-[#64748B]">
              理论值：故障次数 = H·p = {P.hoursPerDay} × {P.pFail}；停机按二项分布逐项求 E[min(故障次数 × 维修小时, H)]；缺陷率按全概率公式；产量期望忽略四舍五入。天数越多，模拟平均越接近理论。
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="text-sm font-semibold text-[#0F172A]">重复模拟整个生产周期：风险损失的分布</p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-36">
            <LabeledNum label="重复次数" value={reps} onCommit={(v) => setReps(Math.round(v))} step={100} min={20} max={2000} />
          </div>
          <div className="w-44">
            <LabeledNum label="周期风险预算" unit="元" value={budget} onCommit={setBudget} step={5000} min={0} />
          </div>
          <ActionButton variant="primary" onClick={doRepeat} disabled={errors.length > 0}>
            <Repeat className="h-4 w-4" />
            按当前参数重复模拟 {reps} 次
          </ActionButton>
          {repeat ? (
            <ActionButton onClick={exportRepeat}>
              <Download className="h-4 w-4" />
              导出 CSV
            </ActionButton>
          ) : null}
        </div>
        {repeat ? (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
            <ChartBox title={`${losses.length} 次模拟：每个 ${repeat.params.days} 天周期的风险损失分布`} note="红线 = 预算；紫线 = 95% 分位数（只有 5% 的周期损失超过它）。">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hist} margin={{ top: 8, right: 8, left: -10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="mid" type="number" domain={["dataMin", "dataMax"]} tick={AXIS_TICK} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                  <YAxis tick={AXIS_TICK} allowDecimals={false} />
                  <Tooltip formatter={(v) => `${v} 次`} labelFormatter={(l) => `约 ${money(Number(l))}`} />
                  <Bar dataKey="count" name="次数" fill={COLORS.blue} isAnimationActive={false} />
                  <ReferenceLine x={budget} stroke={COLORS.red} strokeWidth={2} ifOverflow="extendDomain" />
                  <ReferenceLine x={q95} stroke={COLORS.purple} strokeDasharray="4 3" />
                </BarChart>
              </ResponsiveContainer>
            </ChartBox>
            <div className="space-y-2">
              <StatCard label="平均周期风险损失" value={money(meanLoss)} tone="blue" hint={`理论期望 ${money(repTheory)}`} />
              <StatCard label="标准差" value={money(sdLoss)} hint={`平均值的标准误 ≈ ${money(sdLoss / Math.sqrt(losses.length))}`} />
              <StatCard label="95% 分位数" value={money(q95)} tone="orange" />
              <StatCard label={`P(损失 > 预算 ${money(budget)})`} value={fmtPercent(pOver, 1)} tone="red" hint={`${losses.filter((l) => l > budget).length} / ${losses.length} 次超预算`} />
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#94A3B8]">一次模拟只是一种可能的结果。重复模拟很多次，才能看到损失的整体分布和超预算的概率。</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Notice tone="blue">模拟器使用的独立性假设：原材料批次与设备故障相互独立；各运行小时的故障相互独立；给定当天原材料状态，各件产品是否缺陷相互独立。</Notice>
        <Notice tone="orange">使用的条件概率规则：原材料异常 → 缺陷概率放大；缺陷 → 返工或直接报废；返工 → 以一定概率仍报废；故障 → 停机 → 减产。这些因果关系不能用“概率相加”代替。</Notice>
      </div>
    </div>
  );
}
