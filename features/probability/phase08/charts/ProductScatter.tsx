"use client";

import {
  CartesianGrid,
  Legend,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt, niceAxis } from "../utils/stats";

export interface ScatterSeries {
  name: string;
  color: string;
  values: number[];
}

export interface HLine {
  y: number;
  label?: string;
  color: string;
  dashed?: boolean;
  position?: "insideTopRight" | "insideBottomRight" | "insideTopLeft" | "insideBottomLeft" | "right";
}

export interface HBand {
  y1: number;
  y2: number;
  color: string;
  opacity: number;
}

interface ProductScatterProps {
  series: ScatterSeries[];
  yDomain: [number, number];
  lines?: HLine[];
  bands?: HBand[];
  /** 纵轴标题 */
  yTitle?: string;
  digits?: number;
  height?: number;
  ariaLabel: string;
}

/** 散点图（Recharts）：横轴是产品编号，纵轴是测得的长度；可叠加平均值参考线与 ±kσ 色带 */
export function ProductScatter({
  series,
  yDomain,
  lines = [],
  bands = [],
  yTitle = "长度（mm）",
  digits = 2,
  height = 300,
  ariaLabel,
}: ProductScatterProps) {
  const maxCount = Math.max(1, ...series.map((s) => s.values.length));
  const yAxis = niceAxis(yDomain[0], yDomain[1], 5);
  const yTicks = yAxis.ticks.filter((t) => t >= yDomain[0] - 1e-9 && t <= yDomain[1] + 1e-9);
  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ScatterChart margin={{ top: 16, right: 20, bottom: 24, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="id"
            name="产品编号"
            domain={[0, maxCount + 1]}
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: "产品编号", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            type="number"
            dataKey="length"
            name="长度"
            domain={yDomain}
            ticks={yTicks}
            allowDataOverflow
            tickFormatter={(v: number) => fmt(v, yAxis.step < 1 ? 1 : 0)}
            tick={{ fontSize: 11, fill: "#475569" }}
            width={52}
            label={{ value: yTitle, angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }}
          />
          {bands.map((band, i) => (
            <ReferenceArea key={`band-${i}`} y1={band.y1} y2={band.y2} fill={band.color} fillOpacity={band.opacity} ifOverflow="hidden" />
          ))}
          {lines.map((line, i) => (
            <ReferenceLine
              key={`line-${i}`}
              y={line.y}
              stroke={line.color}
              strokeWidth={1.8}
              strokeDasharray={line.dashed === false ? undefined : "6 4"}
              ifOverflow="hidden"
              label={line.label ? { value: line.label, position: line.position ?? "insideTopRight", fontSize: 11, fill: line.color } : undefined}
            />
          ))}
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            formatter={(value, name) => [name === "长度" ? `${fmt(Number(value), digits)} mm` : String(value), String(name)]}
          />
          {series.length > 1 ? <Legend verticalAlign="top" height={26} /> : null}
          {series.map((s) => (
            <Scatter
              key={s.name}
              name={s.name}
              data={s.values.map((length, i) => ({ id: i + 1, length }))}
              fill={s.color}
              isAnimationActive={false}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
