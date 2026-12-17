"use client";

import {
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ScatterStripProps {
  values: number[];
  center: number;
  halfRange: number;
  /** 合格区间（画成绿色带） */
  band?: [number, number] | null;
  height?: number;
  ariaLabel: string;
}

/** 散点图：横轴是产品编号，纵轴是该产品的实际重量；绿色带表示合格范围 */
export function ScatterStrip({ values, center, halfRange, band = null, height = 280, ariaLabel }: ScatterStripProps) {
  const points = values.map((value, i) => ({
    id: i + 1,
    weight: value,
    ok: band ? value >= band[0] && value <= band[1] : true,
  }));
  const pad = Math.max(halfRange * 1.25, 0.05);
  const yMin = center - pad;
  const yMax = center + pad;
  const good = points.filter((p) => p.ok);
  const bad = points.filter((p) => !p.ok);

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <ScatterChart margin={{ top: 14, right: 16, bottom: 24, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            type="number"
            dataKey="id"
            name="产品编号"
            domain={[0, Math.max(values.length, 1) + 1]}
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#475569" }}
            label={{ value: "产品编号", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            type="number"
            dataKey="weight"
            name="实际重量"
            domain={[yMin, yMax]}
            tickFormatter={(v: number) => v.toFixed(pad < 1 ? 2 : 1)}
            tick={{ fontSize: 11, fill: "#475569" }}
            width={56}
            label={{ value: "重量（克）", angle: -90, position: "insideLeft", offset: 6, fontSize: 12, fill: "#64748B" }}
          />
          {band ? <ReferenceArea y1={band[0]} y2={band[1]} fill="#BBF7D0" fillOpacity={0.45} ifOverflow="hidden" /> : null}
          <ReferenceLine y={center} stroke="#16A34A" strokeDasharray="5 4" label={{ value: `标准 ${center} 克`, position: "right", fontSize: 11, fill: "#166534" }} />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            formatter={(value, name) => [name === "实际重量" ? `${Number(value).toFixed(3)} 克` : String(value), String(name)]}
          />
          <Scatter name="实际重量" data={good} fill="#2563EB" isAnimationActive={false} />
          {bad.length > 0 ? <Scatter name="超出合格范围" data={bad} fill="#DC2626" isAnimationActive={false} /> : null}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
