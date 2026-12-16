"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtPercent } from "../utils/random";

export interface FrequencyDatum {
  label: string;
  /** 实际频率（0—1） */
  actual: number;
  /** 理论概率（0—1），可选 */
  theory?: number;
}

interface FrequencyBarChartProps {
  data: FrequencyDatum[];
  xTitle?: string;
  actualName?: string;
  theoryName?: string;
  height?: number;
  ariaLabel: string;
}

/** 频率柱状图：蓝色=实际频率，绿色=理论概率（有则显示） */
export function FrequencyBarChart({
  data,
  xTitle = "取值",
  actualName = "实际频率",
  theoryName = "理论概率",
  height = 280,
  ariaLabel,
}: FrequencyBarChartProps) {
  const hasTheory = data.some((d) => d.theory !== undefined);
  const maxValue = Math.max(0.1, ...data.map((d) => Math.max(d.actual, d.theory ?? 0)));
  const top = Math.min(1, Math.ceil(maxValue * 10 + 1) / 10);

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <BarChart data={data} margin={{ top: 12, right: 16, bottom: 22, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: "#475569" }}
            label={{ value: xTitle, position: "insideBottom", offset: -12, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, top]}
            tick={{ fontSize: 12, fill: "#475569" }}
            tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
            width={44}
          />
          <Tooltip
            formatter={(value, name) => [fmtPercent(Number(value), 1), String(name)]}
            cursor={{ fill: "#EFF6FF" }}
          />
          {hasTheory ? <Legend verticalAlign="top" height={28} /> : null}
          <Bar
            dataKey="actual"
            name={actualName}
            fill="#2563EB"
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
          {hasTheory ? (
            <Bar
              dataKey="theory"
              name={theoryName}
              fill="#86EFAC"
              stroke="#16A34A"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          ) : null}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
