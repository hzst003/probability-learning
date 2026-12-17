"use client";

import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fnum, safe, type HistogramBin } from "../utils/continuous";

interface HistogramChartProps {
  bins: HistogramBin[];
  /** "density"：纵轴是频率密度，可与密度曲线叠加；"count"：纵轴是频数 */
  mode?: "density" | "count";
  /** 理论密度曲线（仅 density 模式） */
  theory?: (x: number) => number;
  theoryName?: string;
  /** 高亮区间：中心落在其中的柱子用深色 */
  highlight?: [number, number] | null;
  xTitle: string;
  height?: number;
  ariaLabel: string;
}

const BASE = "#93C5FD";
const ACTIVE = "#2563EB";

/** 直方图（Recharts）：柱子 = 模拟样本，折线 = 理论密度 */
export function HistogramChart({
  bins,
  mode = "density",
  theory,
  theoryName = "理论密度曲线",
  highlight = null,
  xTitle,
  height = 280,
  ariaLabel,
}: HistogramChartProps) {
  const width = bins.length > 0 ? bins[0].hi - bins[0].lo : 1;
  const digits = width >= 1 ? 1 : width >= 0.1 ? 2 : 3;
  const data = bins.map((bin) => ({
    label: bin.center.toFixed(digits),
    center: bin.center,
    value: mode === "density" ? bin.density : bin.count,
    theory: mode === "density" && theory ? safe(theory(bin.center)) : undefined,
    count: bin.count,
  }));
  const maxValue = Math.max(1e-9, ...data.map((d) => Math.max(d.value, d.theory ?? 0)));
  const tickEvery = data.length > 14 ? Math.ceil(data.length / 12) - 1 : 0;

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ComposedChart data={data} margin={{ top: 14, right: 12, bottom: 24, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            interval={tickEvery}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: xTitle, position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, mode === "count" ? Math.max(4, Math.ceil(maxValue * 1.15)) : maxValue * 1.15]}
            allowDecimals={mode === "density"}
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => (mode === "count" ? String(Math.round(v)) : v.toFixed(2))}
            width={46}
            label={{
              value: mode === "count" ? "频数" : "频率密度",
              angle: -90,
              position: "insideLeft",
              offset: 14,
              fontSize: 12,
              fill: "#64748B",
            }}
          />
          <Tooltip
            formatter={(value, name) => [mode === "count" && name !== theoryName ? String(value) : fnum(Number(value), 4), String(name)]}
            labelFormatter={(label) => `区间中心 ${label}`}
            cursor={{ fill: "#EFF6FF" }}
          />
          {theory && mode === "density" ? <Legend verticalAlign="top" height={26} /> : null}
          <Bar dataKey="value" name={mode === "count" ? "产品数量" : "模拟频率密度"} isAnimationActive={false} radius={[3, 3, 0, 0]}>
            {data.map((d, i) => (
              <Cell
                key={i}
                fill={highlight && d.center >= Math.min(...highlight) && d.center <= Math.max(...highlight) ? ACTIVE : BASE}
              />
            ))}
          </Bar>
          {theory && mode === "density" ? (
            <Line
              dataKey="theory"
              name={theoryName}
              type="monotone"
              stroke="#F59E0B"
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
          ) : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
