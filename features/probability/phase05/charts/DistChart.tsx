"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtProb, fmtProbPercent } from "../utils/discrete";

interface DistChartProps {
  /** 横轴标签（每个取值一个） */
  labels: string[];
  /** 理论概率（由公式精确计算） */
  theory: number[];
  /** 模拟得到的频率（可选）。理论与模拟分成两个系列、两种颜色分开显示 */
  simulated?: number[];
  theoryName?: string;
  simulatedName?: string;
  /** 当前选中的柱子（高亮） */
  selectedIndex?: number | null;
  onSelect?: (index: number) => void;
  /** 返回 true 的柱子用“强调色”显示（例如 k ≥ 某值的区域） */
  highlight?: (index: number) => boolean;
  /** 每根理论柱的固定颜色（优先于高亮色） */
  colors?: string[];
  xTitle?: string;
  height?: number;
  ariaLabel: string;
  /** 在柱顶显示数值（取值很多时请关闭） */
  showValues?: boolean;
  /** 竖直参考线：落在第几根柱子上（如期望值） */
  referenceIndex?: number | null;
  referenceLabel?: string;
}

const BASE = "#93C5FD";
const ACTIVE = "#1D4ED8";
const HIGHLIGHT = "#60A5FA";
const SIM = "#F59E0B";

/** 离散分布柱状图：蓝色 = 理论概率，橙色 = 模拟频率；所有数据都来自 props，实时更新 */
export function DistChart({
  labels,
  theory,
  simulated,
  theoryName = "理论概率",
  simulatedName = "模拟频率",
  selectedIndex = null,
  onSelect,
  highlight,
  colors,
  xTitle = "取值 x",
  height = 280,
  ariaLabel,
  showValues = false,
  referenceIndex = null,
  referenceLabel,
}: DistChartProps) {
  const data = labels.map((label, i) => ({
    label,
    theory: Number.isFinite(theory[i]) ? theory[i] : 0,
    sim: simulated && Number.isFinite(simulated[i]) ? simulated[i] : 0,
  }));
  const maxValue = Math.max(0.05, ...data.map((d) => Math.max(d.theory, simulated ? d.sim : 0)));
  const top = Math.min(1, Math.ceil(maxValue * 10 * 1.12) / 10);
  const percentDigits = top < 0.2 ? 1 : 0;
  const tickInterval = labels.length > 16 ? Math.ceil(labels.length / 14) - 1 : 0;

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <BarChart data={data} margin={{ top: 14, right: 12, bottom: 22, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            interval={tickInterval}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: xTitle, position: "insideBottom", offset: -12, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, top]}
            tick={{ fontSize: 11, fill: "#475569" }}
            tickFormatter={(v: number) => `${(v * 100).toFixed(percentDigits)}%`}
            width={46}
          />
          <Tooltip
            formatter={(value, name) => [fmtProb(Number(value), 5), String(name)]}
            labelFormatter={(label) => `取值 ${label}`}
            cursor={{ fill: "#EFF6FF" }}
          />
          {simulated ? <Legend verticalAlign="top" height={26} /> : null}
          {referenceIndex !== null && referenceIndex >= 0 && referenceIndex < labels.length ? (
            <ReferenceLine
              x={labels[referenceIndex]}
              stroke="#16A34A"
              strokeDasharray="5 4"
              label={referenceLabel ? { value: referenceLabel, position: "top", fontSize: 11, fill: "#166534" } : undefined}
            />
          ) : null}
          <Bar
            dataKey="theory"
            name={theoryName}
            isAnimationActive={false}
            radius={[4, 4, 0, 0]}
            cursor={onSelect ? "pointer" : "default"}
            onClick={(_, index) => onSelect?.(index)}
            label={
              showValues
                ? {
                    position: "top",
                    fontSize: 11,
                    fill: "#0F172A",
                    formatter: (value: unknown) => fmtProbPercent(Number(value), 1),
                  }
                : undefined
            }
          >
            {data.map((_, i) => (
              <Cell
                key={i}
                fill={colors?.[i] ?? (selectedIndex === i ? ACTIVE : highlight?.(i) ? HIGHLIGHT : BASE)}
                stroke={selectedIndex === i ? "#0F172A" : "none"}
                strokeWidth={selectedIndex === i ? 2 : 0}
              />
            ))}
          </Bar>
          {simulated ? (
            <Bar dataKey="sim" name={simulatedName} fill={SIM} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          ) : null}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
