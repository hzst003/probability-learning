"use client";

import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { fmt, niceAxis } from "../../phase08/utils/stats";
import type { SalesRecord } from "../utils/joint";

const BLUE = "#2563EB";
const ORANGE = "#F97316";
const SKY = "#0EA5E9";

export interface SalesPoint extends SalesRecord {
  profit: number;
}

interface SalesScatterProps {
  points: SalesPoint[];
  selected: number | null;
  onSelect: (index: number | null) => void;
  /** 额外画出“当前模拟点”（橙色），用于互动实验里的预览 */
  preview?: { x: number; y: number } | null;
  height?: number;
  ariaLabel: string;
}

/** 二维销量散点图（Recharts）：横轴商品 A 销量 X，纵轴商品 B 销量 Y，一个点 = 一天；点击数据点查看详情 */
export function SalesScatter({ points, selected, onSelect, preview = null, height = 340, ariaLabel }: SalesScatterProps) {
  const xs = [...points.map((p) => p.x), ...(preview ? [preview.x] : [])];
  const ys = [...points.map((p) => p.y), ...(preview ? [preview.y] : [])];
  const xAxis = niceAxis(0, Math.max(10, ...xs) * 1.1, 6);
  const yAxis = niceAxis(0, Math.max(10, ...ys) * 1.1, 6);
  const rows = points.map((p, index) => ({ ...p, index }));
  const previewRows = preview ? [{ x: preview.x, y: preview.y, day: "当前设置" }] : [];

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ScatterChart margin={{ top: 20, right: 24, bottom: 28, left: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="x"
            name="商品 A 销量 X"
            domain={xAxis.domain}
            ticks={xAxis.ticks}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: "商品 A（饮料）销量 X（件）", position: "insideBottom", offset: -16, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="商品 B 销量 Y"
            domain={yAxis.domain}
            ticks={yAxis.ticks}
            tick={{ fontSize: 11, fill: "#475569" }}
            width={52}
            label={{ value: "商品 B（零食）销量 Y（件）", angle: -90, position: "insideLeft", offset: 4, fontSize: 12, fill: "#64748B" }}
          />
          <ZAxis range={[90, 90]} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <Scatter name="每天的销量 (X, Y)" data={rows} fill={BLUE} isAnimationActive={false}>
            {rows.map((row) => (
              <Cell
                key={row.index}
                fill={selected === row.index ? ORANGE : BLUE}
                stroke={selected === row.index ? "#9A3412" : "#1E40AF"}
                style={{ cursor: "pointer" }}
                onClick={() => onSelect(selected === row.index ? null : row.index)}
              />
            ))}
            {rows.length <= 12 ? <LabelList dataKey="day" position="top" fontSize={11} fill="#0F172A" /> : null}
          </Scatter>
          {previewRows.length > 0 ? (
            <Scatter name="当前滑块设置" data={previewRows} fill={ORANGE} shape="diamond" isAnimationActive={false}>
              <LabelList dataKey="day" position="top" fontSize={11} fill="#9A3412" />
            </Scatter>
          ) : null}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

interface SalesComboProps {
  points: SalesPoint[];
  height?: number;
  ariaLabel: string;
}

/** 商品销量组合图：每一天两根柱子（X 与 Y）并排，直观看到“这一天的销量组合” */
export function SalesComboChart({ points, height = 300, ariaLabel }: SalesComboProps) {
  const rows = points.map((p, i) => ({ name: points.length <= 10 ? p.day : String(i + 1), x: p.x, y: p.y }));
  const top = Math.max(10, ...points.flatMap((p) => [p.x, p.y]));
  const axis = niceAxis(0, top * 1.15, 6);
  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ComposedChart data={rows} margin={{ top: 22, right: 16, bottom: 26, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            dataKey="name"
            interval={points.length > 20 ? Math.ceil(points.length / 12) - 1 : 0}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: points.length <= 10 ? "日期" : "第几条记录", position: "insideBottom", offset: -16, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={axis.domain}
            ticks={axis.ticks}
            tick={{ fontSize: 11, fill: "#475569" }}
            width={46}
            label={{ value: "销量（件）", angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }}
          />
          <Tooltip cursor={{ fill: "#EFF6FF" }} />
          <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="x" name="商品 A 销量 X" fill={BLUE} isAnimationActive={false} radius={[3, 3, 0, 0]}>
            {points.length <= 10 ? <LabelList dataKey="x" position="top" fontSize={11} fill="#1D4ED8" /> : null}
          </Bar>
          <Bar dataKey="y" name="商品 B 销量 Y" fill={SKY} isAnimationActive={false} radius={[3, 3, 0, 0]}>
            {points.length <= 10 ? <LabelList dataKey="y" position="top" fontSize={11} fill="#0369A1" /> : null}
          </Bar>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

interface ProfitRelationProps {
  points: SalesPoint[];
  profitA: number;
  profitB: number;
  height?: number;
  ariaLabel: string;
}

/** 销量与利润关系图：横轴销量，纵轴总利润 Z=aX+bY。蓝点 = (X, Z)，青点 = (Y, Z) */
export function ProfitRelationChart({ points, profitA, profitB, height = 320, ariaLabel }: ProfitRelationProps) {
  const xRows = points.map((p) => ({ q: p.x, z: p.profit }));
  const yRows = points.map((p) => ({ q: p.y, z: p.profit }));
  const qAxis = niceAxis(0, Math.max(10, ...points.flatMap((p) => [p.x, p.y])) * 1.1, 6);
  const zAxis = niceAxis(0, Math.max(10, ...points.map((p) => p.profit)) * 1.1, 6);
  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ScatterChart margin={{ top: 20, right: 24, bottom: 28, left: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="q"
            name="销量"
            domain={qAxis.domain}
            ticks={qAxis.ticks}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: "销量（件）", position: "insideBottom", offset: -16, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            type="number"
            dataKey="z"
            name="总利润 Z"
            domain={zAxis.domain}
            ticks={zAxis.ticks}
            tick={{ fontSize: 11, fill: "#475569" }}
            width={56}
            label={{ value: `总利润 Z=${fmt(profitA, 0)}X+${fmt(profitB, 0)}Y（元）`, angle: -90, position: "insideLeft", offset: 0, fontSize: 12, fill: "#64748B" }}
          />
          <ZAxis range={[70, 70]} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: 12 }} />
          <Scatter name="(X, Z)：A 销量与利润" data={xRows} fill={BLUE} isAnimationActive={false} />
          <Scatter name="(Y, Z)：B 销量与利润" data={yRows} fill={SKY} shape="triangle" isAnimationActive={false} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
