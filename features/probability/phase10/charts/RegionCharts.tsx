"use client";

import {
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { type JointPoint, PROB_TOL, fmtP } from "../utils/joint";

const BLUE = "#2563EB";
const ORANGE = "#F97316";
const SLATE = "#94A3B8";

interface RegionPlaneProps {
  points: JointPoint[];
  /** 当前阈值：X≤x0 且 Y≤y0 */
  xLimit: number;
  yLimit: number;
  xDomain: [number, number];
  yDomain: [number, number];
  xTicks: number[];
  yTicks: number[];
  height?: number;
  ariaLabel: string;
}

/**
 * 二维平面上的离散联合分布：每个点是一个可能的结果 (x, y)，点越大概率越大。
 * 两条橙色虚线是 X=x0、Y=y0；左下方的橙色区域就是“X≤x0 且 Y≤y0”，落在区域内的点（橙色）概率之和就是 F(x0,y0)。
 */
export function RegionPlane({ points, xLimit, yLimit, xDomain, yDomain, xTicks, yTicks, height = 380, ariaLabel }: RegionPlaneProps) {
  const rows = points.map((pt) => ({
    ...pt,
    inside: pt.x <= xLimit + PROB_TOL && pt.y <= yLimit + PROB_TOL,
    tag: `${pt.label} ${fmtP(pt.p)}`,
  }));
  const maxP = Math.max(0.1, ...points.map((pt) => pt.p));
  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ScatterChart margin={{ top: 24, right: 36, bottom: 30, left: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="x"
            name="商品 A 销量 X"
            domain={xDomain}
            ticks={xTicks}
            allowDataOverflow
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: "商品 A 销量 X（件）", position: "insideBottom", offset: -18, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="商品 B 销量 Y"
            domain={yDomain}
            ticks={yTicks}
            allowDataOverflow
            width={52}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: "商品 B 销量 Y（件）", angle: -90, position: "insideLeft", offset: 4, fontSize: 12, fill: "#64748B" }}
          />
          <ZAxis type="number" dataKey="p" domain={[0, maxP]} range={[160, 1400]} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <ReferenceArea
            x1={xDomain[0]}
            x2={Math.max(xDomain[0], Math.min(xLimit, xDomain[1]))}
            y1={yDomain[0]}
            y2={Math.max(yDomain[0], Math.min(yLimit, yDomain[1]))}
            fill={ORANGE}
            fillOpacity={0.16}
            stroke={ORANGE}
            strokeOpacity={0.4}
            ifOverflow="hidden"
          />
          <ReferenceLine x={xLimit} stroke={ORANGE} strokeWidth={2} strokeDasharray="6 4" label={{ value: `X = ${xLimit}`, position: "top", fontSize: 12, fill: "#C2410C" }} />
          <ReferenceLine y={yLimit} stroke={ORANGE} strokeWidth={2} strokeDasharray="6 4" label={{ value: `Y = ${yLimit}`, position: "right", fontSize: 12, fill: "#C2410C" }} />
          <Scatter name="可能的结果 (x, y)" data={rows} isAnimationActive={false}>
            {rows.map((row, i) => (
              <Cell key={i} fill={row.inside ? ORANGE : BLUE} fillOpacity={row.inside ? 0.9 : 0.55} stroke={row.inside ? "#9A3412" : "#1E40AF"} />
            ))}
            <LabelList dataKey="tag" position="top" fontSize={11} fill="#0F172A" />
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
      <p className="mt-1 text-xs text-[#64748B]">点的大小表示概率（离散点，不是连续密度曲面）；橙色点 = 同时满足 X≤{xLimit} 且 Y≤{yLimit}；蓝色点不满足。</p>
    </div>
  );
}

interface StepCdfProps {
  data: { t: number; f: number }[];
  /** 当前阈值与函数值，画成橙色参考点 */
  at: number;
  value: number;
  xTitle: string;
  yTitle: string;
  lineName: string;
  color?: string;
  xTicks: number[];
  height?: number;
  ariaLabel: string;
}

/** 联合分布函数沿某一个方向的变化：另一个阈值固定，F 随阈值增大呈阶梯上升，最大为 1 */
export function StepCdfChart({ data, at, value, xTitle, yTitle, lineName, color = BLUE, xTicks, height = 260, ariaLabel }: StepCdfProps) {
  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 480, height }}>
        <LineChart data={data} margin={{ top: 16, right: 20, bottom: 28, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="t"
            domain={[xTicks[0], xTicks[xTicks.length - 1]]}
            ticks={xTicks}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: xTitle, position: "insideBottom", offset: -16, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, 1]}
            ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
            tick={{ fontSize: 11, fill: "#475569" }}
            width={46}
            label={{ value: yTitle, angle: -90, position: "insideLeft", offset: 12, fontSize: 12, fill: "#64748B" }}
          />
          <Tooltip formatter={(v) => [fmtP(Number(v)), lineName]} labelFormatter={(l) => `阈值 = ${l}`} />
          <ReferenceLine x={at} stroke={ORANGE} strokeDasharray="5 4" />
          <Line type="stepAfter" dataKey="f" name={lineName} stroke={color} strokeWidth={2.5} dot={{ r: 2.5, fill: color }} isAnimationActive={false} />
          <ReferenceDot x={at} y={value} r={7} fill={ORANGE} stroke="#9A3412" label={{ value: fmtP(value), position: "top", fontSize: 12, fill: "#9A3412" }} />
          <ReferenceLine y={value} stroke={SLATE} strokeDasharray="2 4" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
