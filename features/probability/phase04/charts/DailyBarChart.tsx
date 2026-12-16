"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtMoney } from "../utils/random";

export interface DailyDatum {
  label: string;
  sales: number;
}

interface DailyBarChartProps {
  data: DailyDatum[];
  /** 平均线（可选） */
  average?: number;
  xTitle?: string;
  height?: number;
  ariaLabel: string;
}

/** 每日销售额柱状图：最高日用绿色、最低日用红色，虚线为平均值 */
export function DailyBarChart({
  data,
  average,
  xTitle = "第几天",
  height = 280,
  ariaLabel,
}: DailyBarChartProps) {
  const values = data.map((d) => d.sales);
  const max = values.length > 0 ? Math.max(...values) : 0;
  const min = values.length > 0 ? Math.min(...values) : 0;
  const showMarks = data.length > 1 && max !== min;

  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <BarChart data={data} margin={{ top: 12, right: 16, bottom: 22, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#475569" }}
            interval="preserveStartEnd"
            label={{ value: xTitle, position: "insideBottom", offset: -12, fontSize: 12, fill: "#64748B" }}
          />
          <YAxis
            domain={[0, (dataMax: number) => Math.max(1000, Math.ceil((dataMax * 1.1) / 1000) * 1000)]}
            tick={{ fontSize: 12, fill: "#475569" }}
            width={52}
          />
          <Tooltip
            formatter={(value) => [fmtMoney(Number(value)), "销售额"]}
            cursor={{ fill: "#EFF6FF" }}
          />
          {average !== undefined && Number.isFinite(average) ? (
            <ReferenceLine
              y={average}
              stroke="#F97316"
              strokeDasharray="5 4"
              label={{ value: `平均 ${Math.round(average)}`, position: "insideTopRight", fontSize: 11, fill: "#C2410C" }}
            />
          ) : null}
          <Bar dataKey="sales" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell
                key={i}
                fill={showMarks && d.sales === max ? "#16A34A" : showMarks && d.sales === min ? "#DC2626" : "#3B82F6"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
