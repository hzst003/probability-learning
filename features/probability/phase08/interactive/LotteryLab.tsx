"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Play, RefreshCw, RotateCcw } from "lucide-react";
import { SliderField } from "../../phase03/components/SliderField";
import { NumberField } from "../../phase07/components/NumberField";
import { ActionButton, Chip, Notice, StatCard, SumCheck } from "../../phase05/interactive/ui";
import { RunningAverageChart } from "../charts/RunningAverageChart";
import {
  contributions,
  downsampleSeries,
  expectation,
  fmt,
  fmtPercent,
  fmtSigned,
  isValidDistribution,
  probabilitySum,
  probabilityWhere,
  rebalancePercents,
  runningMeans,
  simulateOutcomes,
  uniformDraws,
  type Outcome,
} from "../utils/stats";

const MAX_RUNS = 10000;
const COUNTS = [10, 100, 1000, 10000] as const;
const NAMES = ["一等奖", "二等奖", "三等奖", "未中奖"];
const DEFAULT_PERCENTS = [5, 15, 30, 50];
const DEFAULT_BONUS = [100, 30, 10];
const DEFAULT_COST = 10;
const ZERO = 1e-9;

/** 第 42 课：抽奖模拟器 */
export function LotteryLab() {
  const [bonus, setBonus] = useState<number[]>(DEFAULT_BONUS);
  const [cost, setCost] = useState<number>(DEFAULT_COST);
  const [percents, setPercents] = useState<number[]>(DEFAULT_PERCENTS);
  const [count, setCount] = useState<number>(1000);
  const [uniforms, setUniforms] = useState<number[] | null>(null);
  const [xScale, setXScale] = useState<"linear" | "log">("log");

  const prizes = useMemo(() => [bonus[0], bonus[1], bonus[2], 0], [bonus]);
  const outcomes: Outcome[] = useMemo(
    () => NAMES.map((label, i) => ({ label, value: prizes[i] - cost, probability: percents[i] / 100 })),
    [prizes, cost, percents],
  );
  const valid = isValidDistribution(outcomes);
  const expected = expectation(outcomes);
  const parts = contributions(outcomes);
  const pWin = probabilityWhere(outcomes, (v) => v > ZERO);
  const pZero = probabilityWhere(outcomes, (v) => Math.abs(v) <= ZERO);
  const pLoss = probabilityWhere(outcomes, (v) => v < -ZERO);

  const sim = useMemo(() => (uniforms && valid ? simulateOutcomes(uniforms, count, outcomes) : null), [uniforms, valid, count, outcomes]);
  const means = useMemo(() => (sim ? runningMeans(sim.values) : []), [sim]);
  const points = useMemo(() => downsampleSeries(means), [means]);
  const gap = sim ? sim.mean - expected : 0;

  const barData = NAMES.map((name, i) => ({
    name,
    theory: outcomes[i].probability,
    actual: sim ? sim.counts[i] / Math.max(1, count) : undefined,
  }));

  function startSimulation() {
    setUniforms(uniformDraws(MAX_RUNS, Math.random));
  }

  function resetAll() {
    setBonus(DEFAULT_BONUS);
    setCost(DEFAULT_COST);
    setPercents(DEFAULT_PERCENTS);
    setCount(1000);
    setUniforms(null);
    setXScale("log");
  }

  function setPrize(index: number, value: number) {
    setBonus((prev) => prev.map((b, i) => (i === index ? value : b)));
  }

  const status =
    Math.abs(expected) <= ZERO
      ? { tone: "blue" as const, text: "期望等于 0：长期平均收益为零，这是一个“公平”的游戏（长期不赚不亏）。" }
      : expected > 0
        ? { tone: "green" as const, text: "期望大于 0：长期平均收益为正。但这不表示每次都能赚钱，单次抽奖仍可能亏掉成本。" }
        : { tone: "red" as const, text: "期望小于 0：长期平均收益为负。多玩几次，平均每次大约会亏这么多。" };

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* 左：参数 */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="col-span-2 text-sm font-semibold text-[#0F172A]">① 奖金与成本（元）</p>
            <NumberField label="一等奖奖金" value={bonus[0]} min={0} max={100000} onCommit={(v) => setPrize(0, v)} unit="元" />
            <NumberField label="二等奖奖金" value={bonus[1]} min={0} max={100000} onCommit={(v) => setPrize(1, v)} unit="元" />
            <NumberField label="三等奖奖金" value={bonus[2]} min={0} max={100000} onCommit={(v) => setPrize(2, v)} unit="元" />
            <NumberField label="每次抽奖成本" value={cost} min={0} max={100000} onCommit={setCost} unit="元" />
          </div>

          <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="text-sm font-semibold text-[#0F172A]">② 各奖项的概率</p>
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
            <SumCheck total={probabilitySum(outcomes)} ok={valid} label="四个概率之和" />
            <p className="text-xs leading-5 text-[#64748B]">拖动任意一个滑块，其余三个会按比例自动调整，四个概率之和始终等于 1。</p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#0F172A]">③ 抽奖次数</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="抽奖次数">
              {COUNTS.map((c) => (
                <Chip key={c} active={count === c} onClick={() => setCount(c)}>
                  {c.toLocaleString("en-US")}
                </Chip>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={startSimulation} disabled={uniforms !== null}>
              <Play className="h-4 w-4" />
              开始抽奖模拟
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

        {/* 右：净收益表与理论期望 */}
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full min-w-[460px] text-left text-sm tabular-nums">
              <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
                <tr>
                  <th className="px-3 py-2">结果</th>
                  <th className="px-3 py-2">奖金</th>
                  <th className="px-3 py-2">成本</th>
                  <th className="px-3 py-2">净收益 x</th>
                  <th className="px-3 py-2">概率 P</th>
                  <th className="px-3 py-2">x × P</th>
                </tr>
              </thead>
              <tbody>
                {outcomes.map((o, i) => (
                  <tr key={o.label} className={i % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}>
                    <td className="px-3 py-1.5 font-medium">{o.label}</td>
                    <td className="px-3 py-1.5">{fmt(prizes[i], 2)}</td>
                    <td className="px-3 py-1.5">{fmt(cost, 2)}</td>
                    <td className={`px-3 py-1.5 font-semibold ${o.value > ZERO ? "text-[#166534]" : o.value < -ZERO ? "text-[#991B1B]" : "text-[#475569]"}`}>{fmtSigned(o.value, 2)}</td>
                    <td className="px-3 py-1.5">{fmt(o.probability, 2)}</td>
                    <td className="px-3 py-1.5">{fmtSigned(parts[i], 2)}</td>
                  </tr>
                ))}
                <tr className="bg-[#EFF6FF] font-semibold text-[#1E3A8A]">
                  <td className="px-3 py-2" colSpan={4}>
                    合计
                  </td>
                  <td className="px-3 py-2">{fmt(probabilitySum(outcomes), 2)}</td>
                  <td className="px-3 py-2">E(X) = {fmtSigned(expected, 2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="理论期望 E(X)（元/次）" tone={expected > ZERO ? "green" : expected < -ZERO ? "red" : "blue"} value={fmtSigned(expected, 2)} />
            <StatCard label="盈利概率（净收益 > 0）" tone="green" value={fmtPercent(pWin, 0)} />
            <StatCard label="亏损概率（净收益 < 0）" tone="red" value={fmtPercent(pLoss, 0)} hint={`持平（净收益 = 0）：${fmtPercent(pZero, 0)}`} />
          </div>
          <Notice tone={status.tone}>{status.text}</Notice>
        </div>
      </div>

      {/* 模拟结果 */}
      {sim ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="理论期望（元/次）" tone="blue" value={fmtSigned(expected, 2)} />
            <StatCard label={`实际累计收益（${count.toLocaleString("en-US")} 次，元）`} tone={sim.total >= 0 ? "green" : "red"} value={fmtSigned(sim.total, 0)} />
            <StatCard label="实际平均收益（元/次）" tone={sim.mean >= 0 ? "green" : "red"} value={fmtSigned(sim.mean, 3)} hint="= 累计收益 ÷ 抽奖次数" />
            <StatCard label="实际平均 − 理论期望（元）" tone="orange" value={fmtSigned(gap, 3)} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">抽奖结果分布：理论概率 vs 实际频率</p>
              <div role="img" aria-label="抽奖结果分布柱状图" className="w-full">
                <ResponsiveContainer width="100%" height={280} initialDimension={{ width: 480, height: 280 }}>
                  <BarChart data={barData} margin={{ top: 14, right: 12, bottom: 8, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                    <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: "#475569" }} tickFormatter={(v: number) => fmt(v, 1)} width={40} />
                    <Tooltip formatter={(value, name) => [fmtPercent(Number(value), 1), String(name)]} cursor={{ fill: "#EFF6FF" }} />
                    <Legend verticalAlign="top" height={26} />
                    <Bar dataKey="theory" name="理论概率" fill="#2563EB" isAnimationActive={false} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="actual" name="实际频率" fill="#F59E0B" isAnimationActive={false} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs leading-5 text-[#64748B]">
                各结果出现次数：{NAMES.map((n, i) => `${n} ${sim.counts[i]} 次`).join("，")}。
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[#0F172A]">累计平均收益变化曲线</p>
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
                unit="元/次"
                xTitle="已抽奖次数"
                ariaLabel="累计平均净收益变化曲线与理论期望参考线"
                height={280}
              />
            </div>
          </div>

          <Notice tone={sim.mean > 0 ? "green" : sim.mean < 0 ? "red" : "blue"}>
            这 {count.toLocaleString("en-US")} 次抽奖里，实际平均净收益是 {fmtSigned(sim.mean, 3)} 元/次，理论期望是 {fmtSigned(expected, 2)} 元/次。
            {sim.counts[3] > 0 ? `其中仍有 ${sim.counts[3]} 次“未中奖”，每次净亏 ${fmt(cost, 2)} 元——正期望不等于每次都赚。` : ""}
          </Notice>
        </div>
      ) : (
        <Notice tone="blue">
          {valid ? "点击「开始抽奖模拟」，按上面的概率随机抽奖，并统计实际累计收益与平均收益。修改奖金、概率或次数后，结果会立即更新。" : "概率不合法，请调整滑块。"}
        </Notice>
      )}
    </div>
  );
}
