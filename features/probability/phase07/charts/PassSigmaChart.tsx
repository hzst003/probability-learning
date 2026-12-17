"use client";

import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fnum, normalIntervalProb } from "../utils/normal";

interface PassSigmaChartProps {
  mu: number;
  lower: number;
  upper: number;
  /** 当前的 σ，图中用橙色圆点标出 */
  sigma: number;
  height?: number;
}

const SIGMA_MIN = 0.3;
const SIGMA_MAX = 6;

/** 合格率随标准差变化的曲线：保持合格范围 [L, U] 与平均值 μ 不变，只改变 σ */
export function PassSigmaChart({ mu, lower, upper, sigma, height = 260 }: PassSigmaChartProps) {
  const data = useMemo(() => {
    const points: { sigma: number; pass: number }[] = [];
    for (let s = SIGMA_MIN; s <= SIGMA_MAX + 1e-9; s += 0.1) {
      const sg = Math.round(s * 10) / 10;
      points.push({ sigma: sg, pass: normalIntervalProb(mu, sg, lower, upper) * 100 });
    }
    return points;
  }, [mu, lower, upper]);

  const current = normalIntervalProb(mu, Math.min(Math.max(sigma, SIGMA_MIN), SIGMA_MAX), lower, upper) * 100;

  return (
    <div role="img" aria-label="合格率随标准差变化的曲线" className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <LineChart data={data} margin={{ top: 14, right: 16, bottom: 26, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            dataKey="sigma"
            type="number"
            domain={[SIGMA_MIN, SIGMA_MAX]}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: "标准差 σ（克）", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => `${v}%`}
            width={48}
            label={{ value: "合格率", angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }}
          />
          <Tooltip formatter={(value) => [`${fnum(Number(value), 3)}%`, "合格率"]} labelFormatter={(label) => `σ = ${label} 克`} />
          <ReferenceLine y={99.73} stroke="#16A34A" strokeDasharray="4 4" label={{ value: "99.73%", position: "insideTopRight", fontSize: 11, fill: "#166534" }} />
          <Line dataKey="pass" name="合格率" type="monotone" stroke="#16A34A" strokeWidth={2.5} dot={false} isAnimationActive={false} />
          <ReferenceDot x={Math.min(Math.max(sigma, SIGMA_MIN), SIGMA_MAX)} y={current} r={6} fill="#EA580C" stroke="#FFFFFF" strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
