"use client";

import {
  CartesianGrid,
  Cell,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { Point2D } from "../utils/bivariate";
import { fmtNum } from "../utils/bivariate";

export interface JointScatterProps {
  points: readonly Point2D[];
  xLabel?: string;
  yLabel?: string;
  xUnit?: string;
  yUnit?: string;
  xDomain?: [number, number];
  yDomain?: [number, number];
  meanX?: number | null;
  meanY?: number | null;
  showMeans?: boolean;
  /** 合格矩形半透明覆盖 */
  passRect?: { a: number; b: number; c: number; d: number } | null;
  highlightIndex?: number | null;
  height?: number;
  color?: string;
  ariaLabel?: string;
}

export function JointScatter({
  points,
  xLabel = "长度 X",
  yLabel = "宽度 Y",
  xUnit = "mm",
  yUnit = "mm",
  xDomain,
  yDomain,
  meanX = null,
  meanY = null,
  showMeans = false,
  passRect = null,
  highlightIndex = null,
  height = 320,
  color = "#2563EB",
  ariaLabel = "二维散点图",
}: JointScatterProps) {
  const data = points.map((p, i) => ({ x: p.x, y: p.y, i }));

  return (
    <div className="w-full" style={{ height }} role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 16, right: 16, bottom: 28, left: 12 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="x"
            name={xLabel}
            domain={xDomain ?? ["auto", "auto"]}
            tick={{ fill: "#64748B", fontSize: 12 }}
            label={{ value: `${xLabel}（${xUnit}）`, position: "insideBottom", offset: -16, fill: "#475569", fontSize: 12 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={yLabel}
            domain={yDomain ?? ["auto", "auto"]}
            tick={{ fill: "#64748B", fontSize: 12 }}
            label={{ value: `${yLabel}（${yUnit}）`, angle: -90, position: "insideLeft", fill: "#475569", fontSize: 12 }}
          />
          <ZAxis range={[60, 60]} />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            formatter={(value, name) => {
              const v = typeof value === "number" ? fmtNum(value, 3) : String(value ?? "—");
              const n = String(name);
              return [v, n === "x" ? `${xLabel}（${xUnit}）` : `${yLabel}（${yUnit}）`];
            }}
            labelFormatter={() => "测量点"}
          />
          {passRect ? (
            <ReferenceArea
              x1={Math.min(passRect.a, passRect.b)}
              x2={Math.max(passRect.a, passRect.b)}
              y1={Math.min(passRect.c, passRect.d)}
              y2={Math.max(passRect.c, passRect.d)}
              fill="#16A34A"
              fillOpacity={0.12}
              stroke="#16A34A"
              strokeOpacity={0.5}
            />
          ) : null}
          {showMeans && meanX !== null && Number.isFinite(meanX) ? (
            <ReferenceLine x={meanX} stroke="#0EA5E9" strokeDasharray="4 4" label={{ value: "x̄", fill: "#0284C7", fontSize: 11 }} />
          ) : null}
          {showMeans && meanY !== null && Number.isFinite(meanY) ? (
            <ReferenceLine y={meanY} stroke="#F97316" strokeDasharray="4 4" label={{ value: "ȳ", fill: "#EA580C", fontSize: 11 }} />
          ) : null}
          <Scatter data={data} fill={color}>
            {data.map((entry) => (
              <Cell
                key={`cell-${entry.i}`}
                fill={highlightIndex === entry.i ? "#DC2626" : color}
                stroke={highlightIndex === entry.i ? "#7F1D1D" : "#1E40AF"}
                strokeWidth={highlightIndex === entry.i ? 2 : 1}
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
