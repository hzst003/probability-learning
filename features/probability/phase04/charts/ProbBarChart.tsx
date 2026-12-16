"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt } from "../utils/random";

interface ProbBarChartProps {
  /** 横轴标签（每个取值一个） */
  labels: string[];
  /** 与 labels 对应的概率 */
  probs: number[];
  /** 当前被选中的柱子下标 */
  selectedIndex?: number | null;
  /** 点击柱子时触发；不传则图表只读 */
  onSelect?: (index: number) => void;
  /** 每根柱子的自定义颜色（如合格=绿、不合格=红） */
  colors?: string[];
  xTitle?: string;
  height?: number;
  ariaLabel: string;
}

const BASE = "#93C5FD";
const ACTIVE = "#1D4ED8";

/** 概率分布列柱状图：柱高 = P(X=x)，可点击选中，由 props 驱动实时更新 */
export function ProbBarChart({
  labels,
  probs,
  selectedIndex = null,
  onSelect,
  colors,
  xTitle = "取值 x",
  height = 280,
  ariaLabel,
}: ProbBarChartProps) {
  const data = labels.map((label, i) => ({ label, p: probs[i] ?? 0 }));
  const maxP = Math.max(0, ...data.map((d) => d.p));
  const top = Math.max(0.4, Math.ceil(maxP * 10 + 1) / 10);

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <BarChart data={data} margin={{ top: 22, right: 16, bottom: 22, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: "#475569" }}
            label={{ value: xTitle, position: "insideBottom", offset: -12, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, top]}
            tick={{ fontSize: 12, fill: "#475569" }}
            tickFormatter={(v: number) => fmt(v, 1)}
            width={40}
          />
          <Tooltip
            formatter={(value) => [fmt(Number(value), 4), "概率 P(X=x)"]}
            cursor={{ fill: "#EFF6FF" }}
          />
          <Bar
            dataKey="p"
            isAnimationActive={false}
            radius={[6, 6, 0, 0]}
            cursor={onSelect ? "pointer" : "default"}
            onClick={(_, index) => onSelect?.(index)}
          >
            {data.map((_, i) => (
              <Cell
                key={i}
                fill={colors?.[i] ?? (selectedIndex === i ? ACTIVE : BASE)}
                stroke={selectedIndex === i ? "#0F172A" : "none"}
                strokeWidth={selectedIndex === i ? 2 : 0}
              />
            ))}
            <LabelList
              dataKey="p"
              position="top"
              formatter={(value) => fmt(Number(value), 2)}
              style={{ fontSize: 12, fill: "#0F172A", fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
