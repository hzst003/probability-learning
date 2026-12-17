"use client";

import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt, niceAxis, safe, type Bin } from "../utils/stats";

export interface VLine {
  x: number;
  label?: string;
  color: string;
  dashed?: boolean;
  /** 标签位置（避免多条线的标签挤在一起） */
  position?: "top" | "insideTopLeft" | "insideTopRight" | "bottom";
}

export interface VBand {
  x1: number;
  x2: number;
  color: string;
  opacity: number;
}

interface HistogramPlotProps {
  bins: Bin[];
  mode: "count" | "density";
  /** 垂直参考线（平均值、理论期望等） */
  lines?: VLine[];
  /** 区间色带（±1σ、±2σ、±3σ 等） */
  bands?: VBand[];
  /** 均匀分布的理论密度：在 [a,b] 内高度为 1/(b−a)（仅 density 模式） */
  uniformTheory?: { a: number; b: number };
  /** 其他理论密度曲线（在每个组中心取值，仅 density 模式） */
  curve?: { fn: (x: number) => number; name: string };
  /** 柱子的颜色（默认浅蓝）；可根据组中心返回不同颜色 */
  barColor?: (center: number) => string;
  xTitle: string;
  height?: number;
  ariaLabel: string;
}

/**
 * 直方图（Recharts）。
 * 横轴是一条真正的数值轴（范围 [第一组下界, 最后一组上界]），
 * 柱子、参考线、色带和理论曲线都画在同一条轴上，所以参考线的位置就是真实的数值位置。
 */
export function HistogramPlot({
  bins,
  mode,
  lines = [],
  bands = [],
  uniformTheory,
  curve,
  barColor,
  xTitle,
  height = 300,
  ariaLabel,
}: HistogramPlotProps) {
  if (bins.length === 0) {
    return null;
  }
  const lo = bins[0].lo;
  const hi = bins[bins.length - 1].hi;
  const width = bins[0].hi - bins[0].lo;
  const digits = width >= 1 ? 1 : 2;
  const rows = bins.map((bin) => ({
    label: bin.center.toFixed(digits),
    center: bin.center,
    value: mode === "density" ? bin.density : bin.count,
    count: bin.count,
    curve: mode === "density" && curve ? safe(curve.fn(bin.center)) : undefined,
  }));
  const theoryHeight = uniformTheory && uniformTheory.b > uniformTheory.a ? 1 / (uniformTheory.b - uniformTheory.a) : 0;
  const maxValue = Math.max(1e-9, ...rows.map((r) => Math.max(r.value, r.curve ?? 0)), mode === "density" ? theoryHeight : 0);
  const yTop = mode === "count" ? Math.max(4, Math.ceil(maxValue * 1.15)) : maxValue * 1.2;
  const xAxis = niceAxis(lo, hi, 7);
  const xTicks = xAxis.ticks.filter((t) => t >= lo - 1e-9 && t <= hi + 1e-9);
  const tickDigits = xAxis.step < 0.1 ? 2 : xAxis.step < 1 ? 1 : 0;

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ComposedChart data={rows} margin={{ top: 22, right: 16, bottom: 24, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            type="number"
            dataKey="center"
            domain={[lo, hi]}
            ticks={xTicks}
            allowDataOverflow
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => fmt(v, tickDigits)}
            padding={{ left: 0, right: 0 }}
            label={{ value: xTitle, position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, yTop]}
            allowDecimals={mode === "density"}
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => (mode === "count" ? String(Math.round(v)) : fmt(v, 2))}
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
            formatter={(value, name) => [mode === "count" && name === "产品数量" ? String(value) : fmt(Number(value), 4), String(name)]}
            labelFormatter={(label) => `区间中心 ${fmt(Number(label), digits)}`}
            cursor={{ fill: "#EFF6FF" }}
          />
          {bands.map((band, i) => (
            <ReferenceArea
              key={`band-${i}`}
              x1={Math.max(lo, band.x1)}
              x2={Math.min(hi, band.x2)}
              fill={band.color}
              fillOpacity={band.opacity}
              ifOverflow="hidden"
            />
          ))}
          <Bar dataKey="value" name={mode === "count" ? "产品数量" : "频率密度"} isAnimationActive={false} radius={[2, 2, 0, 0]}>
            {rows.map((row, i) => (
              <Cell key={i} fill={barColor ? barColor(row.center) : "#60A5FA"} />
            ))}
          </Bar>
          {curve && mode === "density" ? (
            <Line dataKey="curve" name={curve.name} type="monotone" stroke="#F59E0B" strokeWidth={2.5} dot={false} isAnimationActive={false} />
          ) : null}
          {uniformTheory && mode === "density" && theoryHeight > 0 ? (
            <>
              <ReferenceLine
                segment={[
                  { x: uniformTheory.a, y: theoryHeight },
                  { x: uniformTheory.b, y: theoryHeight },
                ]}
                stroke="#F59E0B"
                strokeWidth={3}
                ifOverflow="visible"
              />
              <ReferenceLine
                segment={[
                  { x: uniformTheory.a, y: 0 },
                  { x: uniformTheory.a, y: theoryHeight },
                ]}
                stroke="#F59E0B"
                strokeWidth={3}
                ifOverflow="visible"
              />
              <ReferenceLine
                segment={[
                  { x: uniformTheory.b, y: 0 },
                  { x: uniformTheory.b, y: theoryHeight },
                ]}
                stroke="#F59E0B"
                strokeWidth={3}
                ifOverflow="visible"
              />
            </>
          ) : null}
          {lines.map((line, i) =>
            line.x >= lo && line.x <= hi ? (
              <ReferenceLine
                key={`line-${i}`}
                x={line.x}
                stroke={line.color}
                strokeWidth={2}
                strokeDasharray={line.dashed === false ? undefined : "6 4"}
                ifOverflow="hidden"
                label={line.label ? { value: line.label, position: line.position ?? "top", fontSize: 11, fill: line.color } : undefined}
              />
            ) : null,
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
