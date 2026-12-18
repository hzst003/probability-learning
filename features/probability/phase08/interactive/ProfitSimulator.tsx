"use client";

import { useMemo, useState } from "react";
import { Play, RefreshCw, RotateCcw } from "lucide-react";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard, SumCheck } from "../../phase05/interactive/ui";
import { ContributionChart } from "../charts/ContributionChart";
import { RunningAverageChart } from "../charts/RunningAverageChart";
import {
  downsampleSeries,
  expectation,
  fmt,
  fmtPercent,
  fmtSigned,
  isValidDistribution,
  probabilitySum,
  rebalancePercents,
  runningMeans,
  simulateOutcomes,
  uniformDraws,
  contributions,
  type Outcome,
} from "../utils/stats";

const MAX_RUNS = 10000;
const COUNTS = [10, 100, 1000, 10000] as const;
const DEFAULT_PERCENTS = [50, 30, 20];
const PROFITS = [100, 50, -20];
const NAMES = ["盈利 100 元", "盈利 50 元", "亏损 20 元"];
const PREVIEW_ROWS = 12;

/** 第 41 课：长期收益模拟器 */
export function ProfitSimulator() {
  const [percents, setPercents] = useState<number[]>(DEFAULT_PERCENTS);
  const [count, setCount] = useState<number>(1000);
  /** 一次“开始模拟”生成的 10000 个均匀随机数；改变概率或次数时用它实时重新计算 */
  const [uniforms, setUniforms] = useState<number[] | null>(null);
  const [xScale, setXScale] = useState<"linear" | "log">("log");

  const outcomes: Outcome[] = useMemo(
    () => PROFITS.map((value, i) => ({ label: NAMES[i], value, probability: percents[i] / 100 })),
    [percents],
  );
  const valid = isValidDistribution(outcomes);
  const expected = expectation(outcomes);
  const parts = contributions(outcomes);

  const sim = useMemo(() => (uniforms && valid ? simulateOutcomes(uniforms, count, outcomes) : null), [uniforms, valid, count, outcomes]);
  const means = useMemo(() => (sim ? runningMeans(sim.values) : []), [sim]);
  const points = useMemo(() => downsampleSeries(means), [means]);

  function startSimulation() {
    setUniforms(uniformDraws(MAX_RUNS, Math.random));
  }

  function resetAll() {
    setPercents(DEFAULT_PERCENTS);
    setCount(1000);
    setUniforms(null);
    setXScale("log");
  }

  const gap = sim ? sim.mean - expected : 0;
  const preview = sim ? sim.values.slice(0, PREVIEW_ROWS) : [];
  const previewTotals = preview.reduce<number[]>((acc, v) => [...acc, (acc.length > 0 ? acc[acc.length - 1] : 0) + v], []);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* 左：参数 */}
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#0F172A]">① 销售数量（件）</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="销售数量">
              {COUNTS.map((c) => (
                <Chip key={c} active={count === c} onClick={() => setCount(c)}>
                  {c.toLocaleString("en-US")}
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="text-sm font-semibold text-[#0F172A]">② 三种销售结果的概率</p>
            {NAMES.map((name, i) => (
              <SliderField
                key={name}
                label={`${name} 的概率`}
                value={percents[i]}
                min={0}
                max={100}
                step={1}
                format={(v) => (v / 100).toFixed(2)}
                onChange={(v) => setPercents(rebalancePercents(percents, i, v))}
              />
            ))}
            <SumCheck total={probabilitySum(outcomes)} ok={valid} label="三个概率之和" />
            <p className="text-xs leading-5 text-[#64748B]">拖动任意一个滑块，另外两个会按比例自动调整，保证三个概率之和始终等于 1。</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={startSimulation} disabled={uniforms !== null}>
              <Play className="h-4 w-4" />
              开始模拟
            </ActionButton>
            <ActionButton onClick={startSimulation} disabled={uniforms === null}>
              <RefreshCw className="h-4 w-4" />
              重新模拟
            </ActionButton>
            <ActionButton onClick={resetAll}>
              <RotateCcw className="h-4 w-4" />
              恢复默认
            </ActionButton>
          </div>
        </div>

        {/* 右：理论期望的计算过程 */}
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            {NAMES.map((name, i) => (
              <StatCard
                key={name}
                label={`${name} × 概率`}
                tone={PROFITS[i] >= 0 ? "green" : "red"}
                value={`${PROFITS[i]} × ${(percents[i] / 100).toFixed(2)} = ${fmt(parts[i], 2)}`}
              />
            ))}
          </div>
          <StatCard
            label="理论数学期望 E(X)（元/件）"
            tone="blue"
            value={`${parts.map((p) => fmt(p, 2)).join(" + ").replace(/\+ -/g, "- ")} = ${fmt(expected, 2)}`}
            hint="把每种结果的收益乘以概率，再相加。"
          />
          <ContributionChart
            data={NAMES.map((name, i) => ({ label: name, value: parts[i] }))}
            total={expected}
            totalLabel="E(X)"
            unit="元"
            yTitle="贡献（元）"
            valueName="收益 × 概率"
            ariaLabel="三种结果对数学期望的贡献"
            height={230}
          />
        </div>
      </div>

      {/* 模拟结果 */}
      {sim ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="理论数学期望（元/件）" tone="blue" value={fmt(expected, 2)} />
            <StatCard label={`累计总收益（${count.toLocaleString("en-US")} 件，元）`} tone={sim.total >= 0 ? "green" : "red"} value={fmt(sim.total, 0)} />
            <StatCard label="实际平均收益（元/件）" tone={sim.mean >= 0 ? "green" : "red"} value={fmt(sim.mean, 3)} hint="= 累计总收益 ÷ 销售数量" />
            <StatCard
              label="实际平均 − 理论期望（元）"
              tone="orange"
              value={fmtSigned(gap, 3)}
              hint={`相对误差 ${expected !== 0 ? fmtPercent(Math.abs(gap) / Math.abs(expected), 2) : "—"}`}
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">实际平均收益随销售数量的变化</p>
              <div className="ml-auto flex gap-2" role="group" aria-label="横轴刻度">
                <Chip active={xScale === "log"} onClick={() => setXScale("log")}>
                  对数横轴
                </Chip>
                <Chip active={xScale === "linear"} onClick={() => setXScale("linear")}>
                  线性横轴
                </Chip>
              </div>
            </div>
            <RunningAverageChart
              points={points}
              expected={expected}
              maxN={count}
              xScale={xScale}
              unit="元/件"
              xTitle="已销售的件数"
              ariaLabel="实际平均收益变化曲线与理论期望参考线"
            />
            <Notice tone={Math.abs(gap) < 1 ? "green" : "orange"}>
              销售 {count.toLocaleString("en-US")} 件后，实际平均收益为 {fmt(sim.mean, 3)} 元，与理论期望 {fmt(expected, 2)} 元相差 {fmt(Math.abs(gap), 3)} 元。
              {count <= 100 ? "件数较少时，平均收益还会有明显波动；" : "件数越多，实际平均收益通常越接近理论期望；"}
              把销售数量从 10 逐步改到 10000，观察蓝色曲线如何逐渐贴近绿色虚线。
            </Notice>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">每次实际收益（前 {Math.min(PREVIEW_ROWS, sim.values.length)} 次）</p>
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                <table className="w-full min-w-[320px] text-left text-sm tabular-nums">
                  <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
                    <tr>
                      <th className="px-3 py-2">第几件</th>
                      <th className="px-3 py-2">本次收益（元）</th>
                      <th className="px-3 py-2">累计总收益</th>
                      <th className="px-3 py-2">累计平均</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((value, i) => (
                      <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}>
                        <td className="px-3 py-1.5">{i + 1}</td>
                        <td className={`px-3 py-1.5 font-semibold ${value >= 0 ? "text-[#166534]" : "text-[#991B1B]"}`}>{value}</td>
                        <td className="px-3 py-1.5">{previewTotals[i]}</td>
                        <td className="px-3 py-1.5">{fmt(previewTotals[i] / (i + 1), 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">三种结果：理论概率 vs 实际频率</p>
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                <table className="w-full min-w-[320px] text-left text-sm tabular-nums">
                  <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
                    <tr>
                      <th className="px-3 py-2">结果</th>
                      <th className="px-3 py-2">理论概率</th>
                      <th className="px-3 py-2">出现次数</th>
                      <th className="px-3 py-2">实际频率</th>
                    </tr>
                  </thead>
                  <tbody>
                    {NAMES.map((name, i) => (
                      <tr key={name} className={i % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}>
                        <td className="px-3 py-1.5 font-medium">{name}</td>
                        <td className="px-3 py-1.5">{fmtPercent(outcomes[i].probability, 0)}</td>
                        <td className="px-3 py-1.5">{sim.counts[i]}</td>
                        <td className="px-3 py-1.5">{fmtPercent(sim.counts[i] / Math.max(1, count), 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs leading-5 text-[#64748B]">
                实际平均收益 = (100 × 次数₁ + 50 × 次数₂ − 20 × 次数₃) ÷ 总件数 = 各结果的收益 × 实际频率 之和；当实际频率接近概率时，它就接近数学期望。
              </p>
            </div>
          </div>
        </div>
      ) : (
        <Notice tone="blue">
          {valid ? "点击「开始模拟」，工厂将按上面的概率随机销售所选数量的产品，并画出实际平均收益的变化曲线。" : "概率不合法，请调整滑块。"}
        </Notice>
      )}
    </div>
  );
}
