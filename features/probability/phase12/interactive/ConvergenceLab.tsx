"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Play, RotateCcw } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import {
  createRng,
  deviationCurve,
  estimateDeviationProb,
  fmt,
  fmtPct,
  randomSeed,
} from "../utils/statistics";

const N_GRID = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];

/** 第 62 课：依概率收敛实验室 */
export function ConvergenceLab() {
  const [n, setN] = useState(100);
  const [epsilon, setEpsilon] = useState(0.1);
  const [p] = useState(0.5);
  const [trials, setTrials] = useState(500);
  const [seed, setSeed] = useState(62001);
  const [curveSeed, setCurveSeed] = useState(62111);

  const single = useMemo(() => {
    const rng = createRng(seed);
    return estimateDeviationProb(n, epsilon, p, trials, rng);
  }, [n, epsilon, p, trials, seed]);

  const curve = useMemo(
    () => deviationCurve(N_GRID, epsilon, p, Math.min(trials, 400), curveSeed),
    [epsilon, p, trials, curveSeed],
  );

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs text-[#475569]">
          样本数量 n（{n}）
          <input
            type="range"
            min={10}
            max={10000}
            step={10}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="mt-1 w-full"
          />
        </label>
        <label className="block text-xs text-[#475569]">
          允许误差 ε（{fmt(epsilon, 2)}）
          <input
            type="range"
            min={0.01}
            max={0.5}
            step={0.01}
            value={epsilon}
            onChange={(e) => setEpsilon(Number(e.target.value))}
            className="mt-1 w-full"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#64748B]">模拟重复次数：</span>
        {[100, 500, 1000].map((t) => (
          <Chip key={t} active={trials === t} onClick={() => setTrials(t)}>
            {t} 次
          </Chip>
        ))}
        <ActionButton
          variant="primary"
          onClick={() => {
            setSeed(randomSeed());
            setCurveSeed(randomSeed());
          }}
        >
          <Play className="h-4 w-4" />
          重新模拟
        </ActionButton>
        <ActionButton
          onClick={() => {
            setN(100);
            setEpsilon(0.1);
            setTrials(500);
            setSeed(62001);
            setCurveSeed(62111);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复默认
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="最近一次样本均值 X̄ₙ" value={fmt(single.lastMean, 4)} tone="blue" />
        <StatCard label="当前误差 |X̄ₙ − 0.5|" value={fmt(single.lastError, 4)} tone="slate" />
        <StatCard label="超出误差的模拟次数" value={`${single.exceed} / ${trials}`} tone="orange" />
        <StatCard
          label="模拟偏差概率"
          value={fmtPct(single.prob, 2)}
          tone="green"
          hint={`估计 P(|X̄ₙ−0.5|≥${fmt(epsilon, 2)})`}
        />
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-2 text-sm font-semibold text-[#0F172A]">偏差概率随样本数量 n 的变化（Monte Carlo）</p>
        <p className="mb-2 text-xs text-[#64748B]">
          横轴：样本数量 n；纵轴：模拟得到的 P(|X̄ₙ−p|≥ε)。曲线会因随机性上下抖动，整体趋势随 n 增大而下降。
        </p>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="n"
                scale="log"
                domain={["dataMin", "dataMax"]}
                type="number"
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickFormatter={(v) => String(v)}
                label={{ value: "样本数量 n（对数刻度）", position: "insideBottom", offset: -2, style: { fill: "#64748B", fontSize: 11 } }}
              />
              <YAxis
                domain={[0, "auto"]}
                tick={{ fontSize: 11, fill: "#64748B" }}
                label={{ value: "偏差概率", angle: -90, position: "insideLeft", style: { fill: "#64748B", fontSize: 11 } }}
              />
              <Tooltip
                formatter={(value) => [value === undefined ? "—" : fmtPct(Number(value), 2), "模拟概率"]}
                labelFormatter={(label) => `n = ${label}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="prob"
                name="模拟偏差概率"
                stroke="#2563EB"
                strokeWidth={2}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <Notice>
        依概率收敛的含义是：对任意固定 ε&gt;0，当 n→∞ 时偏离概率趋向 0。Monte Carlo 估计有抽样误差，曲线不必严格单调下降。
      </Notice>
    </div>
  );
}
