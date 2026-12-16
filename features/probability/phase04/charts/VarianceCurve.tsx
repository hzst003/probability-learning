"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SliderField } from "../../phase03/components/SliderField";
import { bernoulliMean, bernoulliVariance, fmt, fmtPercent } from "../utils/random";

const CURVE = Array.from({ length: 101 }, (_, i) => {
  const p = i / 100;
  return { p, mean: bernoulliMean(p), variance: bernoulliVariance(p) };
});

/** 伯努利分布的 E(X)=p 与 D(X)=p(1-p) 随合格率 p 变化的曲线（可拖动 p） */
export function VarianceCurve() {
  const [p, setP] = useState(0.95);
  const mean = bernoulliMean(p);
  const variance = bernoulliVariance(p);

  return (
    <div className="space-y-3">
      <SliderField
        label="合格率 p"
        value={p}
        min={0}
        max={1}
        step={0.01}
        format={(v) => fmtPercent(v, 0)}
        onChange={setP}
      />
      <div role="img" aria-label="期望与方差随合格率变化的曲线" className="w-full">
        <ResponsiveContainer width="100%" height={280} initialDimension={{ width: 640, height: 280 }}>
          <LineChart data={CURVE} margin={{ top: 12, right: 20, bottom: 24, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis
              type="number"
              dataKey="p"
              domain={[0, 1]}
              ticks={[0, 0.25, 0.5, 0.75, 1]}
              tickFormatter={(v: number) => fmt(v, 2)}
              tick={{ fontSize: 12, fill: "#475569" }}
              label={{ value: "合格率 p", position: "insideBottom", offset: -12, fontSize: 12, fill: "#64748B" }}
            />
            <YAxis domain={[0, 1]} tick={{ fontSize: 12, fill: "#475569" }} tickFormatter={(v: number) => fmt(v, 1)} width={40} />
            <Tooltip formatter={(value, name) => [fmt(Number(value), 4), String(name)]} labelFormatter={(l) => `p = ${l}`} />
            <Legend verticalAlign="top" height={28} />
            <Line type="monotone" dataKey="mean" name="期望 E(X)=p" stroke="#2563EB" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="variance" name="方差 D(X)=p(1-p)" stroke="#F97316" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <ReferenceDot x={p} y={mean} r={6} fill="#2563EB" stroke="#FFFFFF" strokeWidth={2} />
            <ReferenceDot x={p} y={variance} r={6} fill="#F97316" stroke="#FFFFFF" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm leading-7 text-[#334155]" role="status">
        当 p = {fmt(p, 2)} 时：E(X) = {fmt(mean, 4)}，D(X) = {fmt(p, 2)} × {fmt(1 - p, 2)} = {fmt(variance, 4)}。
        {variance > 0.2499 ? "p = 0.5 时方差最大（0.25）：结果最难预测。" : variance < 0.0001 ? "p 为 0 或 1 时方差为 0：结果完全确定。" : "p 离 0.5 越远，方差越小，结果越稳定。"}
      </p>
    </div>
  );
}
