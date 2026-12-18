"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RotateCcw } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, fmt, fmtPct, runningFrequency, tossCoin } from "../utils/statistics";

const P = 0.5;

/** 第 61 课：硬币抛掷与大数定律实验室 */
export function CoinTossLab() {
  const [tosses, setTosses] = useState<number[]>([]);
  const [seed, setSeed] = useState(61001);

  const heads = useMemo(() => tosses.reduce((s, t) => s + t, 0), [tosses]);
  const n = tosses.length;
  const freq = n > 0 ? heads / n : 0;
  const error = Math.abs(freq - P);

  const chartData = useMemo(() => {
    const series = runningFrequency(tosses, 280);
    return series.map((p) => ({ n: p.n, freq: p.freq, theory: P }));
  }, [tosses]);

  function append(count: number) {
    const rng = createRng((seed + n * 9973 + count) >>> 0);
    const next = Array.from({ length: count }, () => tossCoin(P, rng) as number);
    setTosses((prev) => {
      const merged = prev.concat(next);
      return merged.length > 20000 ? merged.slice(merged.length - 20000) : merged;
    });
    setSeed((s) => (s + 7919 + count) >>> 0);
  }

  function reset() {
    setTosses([]);
    setSeed(61001);
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        {[1, 20, 100, 1000, 10000].map((c) => (
          <Chip key={c} active={false} onClick={() => append(c)}>
            抛 {c} 次
          </Chip>
        ))}
        <ActionButton onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          重置
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="总抛掷次数 n" value={n} tone="blue" />
        <StatCard label="正面次数" value={heads} tone="green" />
        <StatCard label="反面次数" value={n - heads} tone="slate" />
        <StatCard label="正面频率" value={n > 0 ? fmtPct(freq, 2) : "—"} tone="blue" />
        <StatCard label="理论概率 p" value="0.50" tone="slate" />
        <StatCard label="|频率 − 0.5|" value={n > 0 ? fmt(error, 4) : "—"} tone={error < 0.05 ? "green" : "orange"} />
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-2 text-sm font-semibold text-[#0F172A]">累计正面频率随抛掷次数变化</p>
        <p className="mb-2 text-xs text-[#64748B]">横轴：抛掷次数 n（次）；纵轴：正面累计频率（无量纲）</p>
        <div className="h-[320px] w-full">
          {n === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-[#64748B]">点击上方按钮开始抛掷</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="n"
                  type="number"
                  domain={[1, "dataMax"]}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  label={{ value: "抛掷次数 n", position: "insideBottom", offset: -2, style: { fill: "#64748B", fontSize: 11 } }}
                />
                <YAxis
                  domain={[0, 1]}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  label={{ value: "正面频率", angle: -90, position: "insideLeft", style: { fill: "#64748B", fontSize: 11 } }}
                />
                <Tooltip
                  formatter={(value, name) => [
                    value === undefined ? "—" : fmt(Number(value), 4),
                    name === "freq" ? "累计频率" : "理论概率",
                  ]}
                  labelFormatter={(label) => `n = ${label}`}
                />
                <Legend formatter={(v) => (v === "freq" ? "累计频率" : "理论概率 0.5")} />
                <ReferenceLine y={0.5} stroke="#94A3B8" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="freq" stroke="#2563EB" dot={false} strokeWidth={2} isAnimationActive={false} />
                <Line type="monotone" dataKey="theory" stroke="#94A3B8" dot={false} strokeWidth={1.5} strokeDasharray="6 4" isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <Notice>
        大数定律说：当 n 很大时，频率会依概率靠近 0.5。单次模拟曲线会上下波动，不保证单调逼近——请多点几次「抛 1000 次」观察稳定性。
      </Notice>
    </div>
  );
}
