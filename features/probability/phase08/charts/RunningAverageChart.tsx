"use client";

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
import { fmt, niceAxis, type SeriesPoint } from "../utils/stats";

interface RunningAverageChartProps {
  points: SeriesPoint[];
  /** 理论期望（画成水平参考线） */
  expected: number;
  /** 横轴最大次数 */
  maxN: number;
  /** 横轴刻度：对数刻度更容易看清“前期波动大、后期趋于稳定” */
  xScale?: "linear" | "log";
  /** 纵轴单位（用于标签与提示） */
  unit: string;
  xTitle?: string;
  seriesName?: string;
  referenceName?: string;
  height?: number;
  ariaLabel: string;
}

const LOG_TICKS = [1, 10, 100, 1000, 10000, 100000];

/** 累计平均值变化曲线（Recharts）：蓝色折线 = 实际累计平均，绿色虚线 = 理论期望 */
export function RunningAverageChart({
  points,
  expected,
  maxN,
  xScale = "linear",
  unit,
  xTitle = "已完成的次数",
  seriesName = "实际累计平均",
  referenceName = "理论期望",
  height = 300,
  ariaLabel,
}: RunningAverageChartProps) {
  const values = points.map((p) => p.avg);
  const lo = Math.min(expected, ...values);
  const hi = Math.max(expected, ...values);
  const pad = Math.max((hi - lo) * 0.12, Math.abs(expected) * 0.0005, 0.05);
  const axis = niceAxis(lo - pad, hi + pad, 5);
  const tickDigits = axis.step < 0.01 ? 3 : axis.step < 0.1 ? 2 : axis.step < 1 ? 1 : 0;
  const upper = Math.max(maxN, 2);
  const ticks = xScale === "log" ? LOG_TICKS.filter((t) => t <= upper) : undefined;

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <LineChart data={points} margin={{ top: 14, right: 20, bottom: 24, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="n"
            scale={xScale}
            domain={xScale === "log" ? [1, upper] : [0, upper]}
            ticks={ticks}
            allowDataOverflow
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => String(Math.round(v))}
            label={{ value: xTitle, position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            type="number"
            domain={axis.domain}
            ticks={axis.ticks}
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => fmt(v, tickDigits)}
            width={52}
            label={{ value: unit, angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }}
          />
          <Tooltip
            formatter={(value, name) => [`${fmt(Number(value), 3)}`, String(name)]}
            labelFormatter={(label) => `前 ${label} 次`}
          />
          <Legend verticalAlign="top" height={28} />
          <ReferenceLine
            y={expected}
            stroke="#16A34A"
            strokeWidth={2}
            strokeDasharray="6 4"
            ifOverflow="extendDomain"
            label={{ value: `${referenceName} ${fmt(expected, 2)}`, position: "insideTopRight", fontSize: 12, fill: "#166534" }}
          />
          <Line
            type="monotone"
            dataKey="avg"
            name={seriesName}
            stroke="#2563EB"
            strokeWidth={2.5}
            dot={points.length <= 40}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
