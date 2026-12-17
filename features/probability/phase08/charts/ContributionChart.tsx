"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt, niceAxis } from "../utils/stats";

export interface BarDatum {
  label: string;
  value: number;
  /** 可选：覆盖默认颜色（正数绿色，负数红色） */
  color?: string;
}

interface ContributionChartProps {
  data: BarDatum[];
  /** 可选：总和（画成一条参考线并标出） */
  total?: number;
  totalLabel?: string;
  unit: string;
  yTitle: string;
  digits?: number;
  height?: number;
  ariaLabel: string;
  valueName?: string;
}

const POSITIVE = "#16A34A";
const NEGATIVE = "#DC2626";

/** 柱状图：每根柱子是一项数值（正数绿色，负数红色）；可选地画出总和参考线 */
export function ContributionChart({
  data,
  total,
  totalLabel = "合计",
  unit,
  yTitle,
  digits = 2,
  height = 280,
  ariaLabel,
  valueName = "数值",
}: ContributionChartProps) {
  const values = data.map((d) => d.value);
  const lo = Math.min(0, ...values, total ?? 0);
  const hi = Math.max(0, ...values, total ?? 0);
  const pad = Math.max((hi - lo) * 0.18, 0.5);
  const axis = niceAxis(lo < 0 ? lo - pad : 0, hi + pad, 5);

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <BarChart data={data} margin={{ top: 22, right: 20, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#475569" }} interval={0} tickLine={false} tickMargin={8} />
          <YAxis
            domain={axis.domain}
            ticks={axis.ticks}
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => fmt(v, axis.step < 1 ? 1 : 0)}
            width={52}
            label={{ value: yTitle, angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }}
          />
          <Tooltip formatter={(value) => [`${fmt(Number(value), digits)} ${unit}`, valueName]} cursor={{ fill: "#EFF6FF" }} />
          <ReferenceLine y={0} stroke="#64748B" />
          {total !== undefined ? (
            <ReferenceLine
              y={total}
              stroke="#2563EB"
              strokeWidth={2}
              strokeDasharray="6 4"
              ifOverflow="extendDomain"
              label={{ value: `${totalLabel} ${fmt(total, digits)}`, position: "insideTopRight", fontSize: 12, fill: "#1D4ED8" }}
            />
          ) : null}
          <Bar dataKey="value" name={valueName} isAnimationActive={false} radius={[4, 4, 0, 0]} maxBarSize={72}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.color ?? (d.value >= 0 ? POSITIVE : NEGATIVE)} />
            ))}
            <LabelList dataKey="value" position="top" formatter={(v) => fmt(Number(v), digits)} fontSize={12} fill="#0F172A" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
