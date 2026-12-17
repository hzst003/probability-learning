"use client";

import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt, fmtPercent } from "../utils/stats";

export interface PmfDatum {
  /** 随机变量的取值 x（横轴位置） */
  x: number;
  /** 概率（理论） */
  probability: number;
  /** 可选：实际模拟得到的频率 */
  frequency?: number;
  label?: string;
}

interface PmfChartProps {
  data: PmfDatum[];
  /** 数学期望（画成垂直参考线） */
  expected: number;
  xTitle: string;
  unit: string;
  /** 取值 x 的显示小数位 */
  digits?: number;
  /** 判断每根柱子的颜色：正收益绿色、负收益红色、0 灰色 */
  colorBySign?: boolean;
  height?: number;
  ariaLabel: string;
}

/**
 * 分布列柱状图（Recharts）：横轴是随机变量的取值，柱子高度是概率；
 * 垂直虚线是数学期望，可以把它看成“整个分布的平衡点”。
 * 如果传入了 frequency，会并排画出“理论概率”与“模拟频率”。
 */
export function PmfChart({
  data,
  expected,
  xTitle,
  unit,
  digits = 0,
  colorBySign = true,
  height = 300,
  ariaLabel,
}: PmfChartProps) {
  const xs = data.map((d) => d.x);
  const lo = Math.min(...xs, expected);
  const hi = Math.max(...xs, expected);
  const pad = Math.max((hi - lo) * 0.15, 1);
  const hasFrequency = data.some((d) => d.frequency !== undefined);
  const maxP = Math.max(0.1, ...data.map((d) => Math.max(d.probability, d.frequency ?? 0)));
  const rows = data.map((d) => ({ ...d, frequency: d.frequency ?? 0 }));

  function colorOf(x: number): string {
    if (!colorBySign) {
      return "#2563EB";
    }
    return x > 0 ? "#16A34A" : x < 0 ? "#DC2626" : "#64748B";
  }

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ComposedChart data={rows} margin={{ top: 22, right: 20, bottom: 24, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="x"
            domain={[lo - pad, hi + pad]}
            ticks={xs}
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => fmt(v, digits)}
            label={{ value: xTitle, position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, Math.min(1, maxP * 1.2)]}
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => fmt(v, 2)}
            width={46}
            label={{ value: "概率", angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }}
          />
          <Tooltip
            formatter={(value, name) => [fmtPercent(Number(value), 1), String(name)]}
            labelFormatter={(label) => `x = ${fmt(Number(label), digits)} ${unit}`}
            cursor={{ fill: "#EFF6FF" }}
          />
          <ReferenceLine
            x={expected}
            stroke="#2563EB"
            strokeWidth={2}
            strokeDasharray="6 4"
            label={{ value: `E(X) = ${fmt(expected, 2)}`, position: "top", fontSize: 12, fill: "#1D4ED8" }}
          />
          <Bar dataKey="probability" name="理论概率" barSize={hasFrequency ? 22 : 36} isAnimationActive={false} radius={[4, 4, 0, 0]}>
            {rows.map((d, i) => (
              <Cell key={i} fill={colorOf(d.x)} />
            ))}
            {!hasFrequency ? <LabelList dataKey="probability" position="top" formatter={(v) => fmt(Number(v), 2)} fontSize={12} fill="#0F172A" /> : null}
          </Bar>
          {hasFrequency ? (
            <Bar dataKey="frequency" name="模拟频率" barSize={14} fill="#94A3B8" isAnimationActive={false} radius={[3, 3, 0, 0]} />
          ) : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
