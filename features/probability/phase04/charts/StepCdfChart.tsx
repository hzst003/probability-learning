"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cdfAt, fmt, roundTo } from "../utils/random";

interface StepCdfChartProps {
  /** 取值 x_i（从小到大） */
  values: readonly number[];
  /** 概率 p_i */
  probs: readonly number[];
  /** 当前选中的 x（竖直虚线与圆点的位置）；不传则不显示 */
  x?: number | null;
  /** 鼠标在图上移动时触发；离开图表时传入 null */
  onHover?: (x: number | null) => void;
  /** 点击图表时触发 */
  onPick?: (x: number) => void;
  height?: number;
  ariaLabel: string;
}

const GRID_STEP = 0.05;

/** 分布函数 F(x)=P(X≤x) 的阶梯图：实心点=取到该值，空心点=不取该值（右连续） */
export function StepCdfChart({
  values,
  probs,
  x = null,
  onHover,
  onPick,
  height = 300,
  ariaLabel,
}: StepCdfChartProps) {
  const lo = values.length > 0 ? values[0] - 1 : -1;
  const hi = values.length > 0 ? values[values.length - 1] + 1 : 1;

  // 用 0.05 的细网格画阶梯线：每个网格点上的 F 都是真实计算出来的
  const data = useMemo(() => {
    const points: { x: number; F: number }[] = [];
    const steps = Math.round((hi - lo) / GRID_STEP);
    for (let i = 0; i <= steps; i += 1) {
      const px = roundTo(lo + i * GRID_STEP, 2);
      points.push({ x: px, F: cdfAt(values, probs, px) });
    }
    return points;
  }, [values, probs, lo, hi]);

  const maxF = Math.max(1, ...data.map((d) => d.F));
  const yTop = Math.max(1.1, Math.ceil(maxF * 10 + 1) / 10);
  const ticks: number[] = [];
  for (let t = Math.ceil(lo); t <= hi; t += 1) {
    ticks.push(t);
  }

  const current = x !== null && Number.isFinite(x) ? roundTo(x, 2) : null;
  const currentF = current !== null ? cdfAt(values, probs, current) : null;

  // 每个取值处：跳跃前的高度 before（空心点）与跳跃后的高度 after（实心点）
  const jumps = values.map((v, i) => ({
    v,
    after: cdfAt(values, probs, v),
    before: i === 0 ? 0 : cdfAt(values, probs, values[i - 1]),
    key: i,
  }));

  return (
    <div role="img" aria-label={ariaLabel} className="w-full cursor-crosshair">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <LineChart
          data={data}
          margin={{ top: 16, right: 20, bottom: 24, left: 4 }}
          onMouseMove={(state) => {
            const label = Number(state?.activeLabel);
            if (onHover && state?.isTooltipActive && Number.isFinite(label)) {
              onHover(label);
            }
          }}
          onMouseLeave={() => onHover?.(null)}
          onClick={(state) => {
            const label = Number(state?.activeLabel);
            if (onPick && Number.isFinite(label)) {
              onPick(label);
            }
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="x"
            domain={[lo, hi]}
            ticks={ticks}
            allowDecimals={false}
            tick={{ fontSize: 12, fill: "#475569" }}
            label={{ value: "销售数量 x（件）", position: "insideBottom", offset: -12, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, yTop]}
            ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
            tick={{ fontSize: 12, fill: "#475569" }}
            tickFormatter={(v: number) => fmt(v, 1)}
            width={40}
            label={{ value: "F(x)", angle: -90, position: "insideLeft", fontSize: 12, fill: "#64748B" }}
          />
          <Tooltip
            formatter={(value) => [fmt(Number(value), 4), "F(x)"]}
            labelFormatter={(label) => `x = ${label}`}
          />
          <Line
            type="stepAfter"
            dataKey="F"
            stroke="#2563EB"
            strokeWidth={3}
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
          {jumps.map((j) => (
            <ReferenceDot
              key={`open-${j.key}`}
              x={j.v}
              y={j.before}
              r={5}
              fill="#FFFFFF"
              stroke="#2563EB"
              strokeWidth={2}
              ifOverflow="visible"
            />
          ))}
          {jumps.map((j) => (
            <ReferenceDot
              key={`closed-${j.key}`}
              x={j.v}
              y={j.after}
              r={5}
              fill="#2563EB"
              stroke="#2563EB"
              ifOverflow="visible"
            />
          ))}
          {current !== null && currentF !== null ? (
            <>
              <ReferenceLine x={current} stroke="#F97316" strokeDasharray="5 4" ifOverflow="visible" />
              <ReferenceDot
                x={current}
                y={currentF}
                r={7}
                fill="#F97316"
                stroke="#FFFFFF"
                strokeWidth={2}
                ifOverflow="visible"
              />
            </>
          ) : null}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
