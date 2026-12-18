"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtP, fmtPct } from "../utils/joint";

export interface CompareDatum {
  name: string;
  a: number;
  b?: number;
}

interface CompareBarsProps {
  data: CompareDatum[];
  aName: string;
  bName?: string;
  aColor?: string;
  bColor?: string;
  xTitle: string;
  yTitle?: string;
  /** a、b 的数值类型：概率（0~1，显示为小数）、频数（整数） */
  kind?: "probability" | "count";
  height?: number;
  ariaLabel: string;
}

/** 通用柱状图（Recharts）：一组柱子，或两组并排对比（例如理论概率 vs 模拟频率、条件分布 vs 边缘分布） */
export function CompareBars({
  data,
  aName,
  bName,
  aColor = "#2563EB",
  bColor = "#94A3B8",
  xTitle,
  yTitle = "概率",
  kind = "probability",
  height = 300,
  ariaLabel,
}: CompareBarsProps) {
  const hasB = bName !== undefined && data.some((d) => d.b !== undefined);
  const rows = data.map((d) => ({ name: d.name, a: Number.isFinite(d.a) ? d.a : 0, b: Number.isFinite(d.b ?? 0) ? (d.b ?? 0) : 0 }));
  const maxValue = Math.max(kind === "probability" ? 0.1 : 1, ...rows.map((r) => Math.max(r.a, hasB ? r.b : 0)));
  const top = kind === "probability" ? Math.min(1, Math.ceil(maxValue * 12) / 10) : Math.ceil(maxValue * 1.15);
  const fmtValue = (v: number) => (kind === "probability" ? fmtP(v) : String(Math.round(v)));

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <BarChart data={rows} margin={{ top: 22, right: 16, bottom: 26, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#475569" }}
            interval={0}
            label={{ value: xTitle, position: "insideBottom", offset: -16, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, top]}
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => (kind === "probability" ? v.toFixed(2) : String(Math.round(v)))}
            width={48}
            allowDecimals={kind === "probability"}
            label={{ value: yTitle, angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }}
          />
          <Tooltip
            formatter={(value, name) => [kind === "probability" ? `${fmtP(Number(value))}（${fmtPct(Number(value), 1)}）` : fmtValue(Number(value)), String(name)]}
            cursor={{ fill: "#EFF6FF" }}
          />
          {hasB ? <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: 12 }} /> : null}
          <Bar dataKey="a" name={aName} fill={aColor} barSize={hasB ? 22 : 36} isAnimationActive={false} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="a" position="top" formatter={(v) => fmtValue(Number(v))} fontSize={11} fill="#0F172A" />
          </Bar>
          {hasB ? (
            <Bar dataKey="b" name={bName} fill={bColor} barSize={22} isAnimationActive={false} radius={[4, 4, 0, 0]}>
              <LabelList dataKey="b" position="top" formatter={(v) => fmtValue(Number(v))} fontSize={11} fill="#475569" />
            </Bar>
          ) : null}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
