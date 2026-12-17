"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt } from "../utils/stats";
import type { VLine } from "./HistogramPlot";

interface GroupedHistogramProps {
  rows: { center: number; counts: number[] }[];
  /** 每一组的宽度（用于对齐参考线所在的数值轴） */
  width: number;
  series: { name: string; color: string }[];
  lines?: VLine[];
  xTitle: string;
  height?: number;
  ariaLabel: string;
}

/**
 * 并排直方图：每个分组里并排画出几条生产线的产品数量。
 * 柱子和平均值参考线画在同一条数值轴上，位置对齐。
 */
export function GroupedHistogram({ rows, width, series, lines = [], xTitle, height = 280, ariaLabel }: GroupedHistogramProps) {
  if (rows.length === 0) {
    return null;
  }
  const lo = rows[0].center - width / 2;
  const hi = rows[rows.length - 1].center + width / 2;
  const data = rows.map((row) => {
    const entry: Record<string, number> = { center: row.center };
    series.forEach((s, i) => {
      entry[`s${i}`] = row.counts[i];
    });
    return entry;
  });
  const maxCount = Math.max(1, ...rows.flatMap((r) => r.counts));
  const tickStep = Math.max(1, Math.ceil(rows.length / 10));
  const xTicks = rows.filter((_, i) => i % tickStep === 0).map((r) => r.center);

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ComposedChart data={data} margin={{ top: 22, right: 16, bottom: 24, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            type="number"
            dataKey="center"
            domain={[lo, hi]}
            ticks={xTicks}
            allowDataOverflow
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => fmt(v, width >= 1 ? 0 : 1)}
            padding={{ left: 0, right: 0 }}
            label={{ value: xTitle, position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, Math.max(3, maxCount + 1)]}
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#475569" }}
            width={40}
            label={{ value: "产品数量", angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }}
          />
          <Tooltip cursor={{ fill: "#EFF6FF" }} labelFormatter={(label) => `长度约 ${fmt(Number(label), width >= 1 ? 0 : 1)} mm`} />
          <Legend verticalAlign="top" height={26} />
          {series.map((s, i) => (
            <Bar key={s.name} dataKey={`s${i}`} name={s.name} fill={s.color} isAnimationActive={false} radius={[3, 3, 0, 0]} />
          ))}
          {lines.map((line, i) =>
            line.x >= lo && line.x <= hi ? (
              <ReferenceLine
                key={`line-${i}`}
                x={line.x}
                stroke={line.color}
                strokeWidth={2}
                strokeDasharray={line.dashed === false ? undefined : "6 4"}
                label={line.label ? { value: line.label, position: line.position ?? "top", fontSize: 11, fill: line.color } : undefined}
              />
            ) : null,
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
