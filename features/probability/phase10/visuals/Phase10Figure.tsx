"use client";

import { useState } from "react";
import { RichText } from "../../phase02/components/RichText";
import { CompareBars } from "../charts/CompareBars";
import { JointHeatmap } from "../charts/JointHeatmap";
import { RegionPlane, StepCdfChart } from "../charts/RegionCharts";
import { type SalesPoint, SalesScatter } from "../charts/SalesCharts";
import type { Phase10Figure as Phase10FigureData, Phase10FigureId } from "../types";
import {
  FAULT_TABLE,
  PROFIT_A,
  PROFIT_B,
  SALES_JOINT_POINTS,
  WEEK_RECORDS,
  calculateConditionalDistribution,
  calculateJointDistributionFunction,
  calculateMarginalDistributionX,
  calculateMarginalDistributionY,
  flattenTable,
  summarizeSales,
} from "../utils/joint";

const WEEK_POINTS: SalesPoint[] = (() => {
  const summary = summarizeSales(WEEK_RECORDS, PROFIT_A, PROFIT_B);
  return WEEK_RECORDS.map((r, i) => ({ ...r, profit: summary.profits[i] }));
})();

const CASE_SHORT = ["(0,0) 都正常", "(0,1) 只B故障", "(1,0) 只A故障", "(1,1) 都故障"];

function WeekScatter() {
  const [selected, setSelected] = useState<number | null>(0);
  const chosen = selected !== null ? WEEK_POINTS[selected] : null;
  return (
    <div className="space-y-2">
      <SalesScatter points={WEEK_POINTS} selected={selected} onSelect={setSelected} ariaLabel="一周销量的二维散点图" />
      <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm text-[#475569]">
        {chosen
          ? `${chosen.day}：(X, Y) = (${chosen.x}, ${chosen.y})，利润 Z = ${PROFIT_A}×${chosen.x} + ${PROFIT_B}×${chosen.y} = ${chosen.profit} 元`
          : "点击一个点，查看这一天的销量和利润。"}
      </p>
    </div>
  );
}

function ProfitBars() {
  return (
    <CompareBars
      data={WEEK_POINTS.map((p) => ({ name: p.day, a: p.profit }))}
      aName="总利润 Z（元）"
      kind="count"
      xTitle="日期"
      yTitle="总利润 Z（元）"
      ariaLabel="一周每天总利润的柱状图"
    />
  );
}

function FaultBars() {
  const probs = flattenTable(FAULT_TABLE);
  return (
    <CompareBars
      data={CASE_SHORT.map((name, k) => ({ name, a: probs[k] }))}
      aName="联合概率"
      xTitle="(X, Y) 情况"
      ariaLabel="四种设备状态的联合概率柱状图"
    />
  );
}

function RegionFixed() {
  return (
    <RegionPlane
      points={SALES_JOINT_POINTS}
      xLimit={10}
      yLimit={20}
      xDomain={[0, 20]}
      yDomain={[0, 25]}
      xTicks={[0, 5, 10, 15, 20]}
      yTicks={[0, 5, 10, 15, 20, 25]}
      ariaLabel="x=10、y=20 时的二维区域"
    />
  );
}

function CdfFixed() {
  const data = Array.from({ length: 21 }, (_, t) => ({ t, f: calculateJointDistributionFunction(SALES_JOINT_POINTS, t, 20).value }));
  const value = calculateJointDistributionFunction(SALES_JOINT_POINTS, 10, 20).value;
  return (
    <StepCdfChart
      data={data}
      at={10}
      value={value}
      xTitle="X 的上限 x（件）"
      yTitle="F(x, 20)"
      lineName="F(x, 20)"
      xTicks={[0, 5, 10, 15, 20]}
      ariaLabel="y=20 时联合分布函数随 x 变化的阶梯图"
    />
  );
}

function MarginalBars() {
  const mx = calculateMarginalDistributionX(FAULT_TABLE);
  const my = calculateMarginalDistributionY(FAULT_TABLE);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <CompareBars
        data={mx.map((m) => ({ name: `X=${m.value}`, a: m.probability }))}
        aName="P(X=x)"
        xTitle="X（设备 A：0 正常，1 故障）"
        yTitle="边缘概率"
        height={260}
        ariaLabel="X 的边缘分布"
      />
      <CompareBars
        data={my.map((m) => ({ name: `Y=${m.value}`, a: m.probability }))}
        aName="P(Y=y)"
        aColor="#0EA5E9"
        xTitle="Y（设备 B：0 正常，1 故障）"
        yTitle="边缘概率"
        height={260}
        ariaLabel="Y 的边缘分布"
      />
    </div>
  );
}

function CondVsMarginal() {
  const cond = calculateConditionalDistribution(FAULT_TABLE, "X", 0);
  return (
    <CompareBars
      data={cond.entries.map((e) => ({ name: `Y=${e.value}`, a: e.conditional, b: e.marginal }))}
      aName="条件分布 P(Y=y | X=0)"
      bName="边缘分布 P(Y=y)"
      aColor="#16A34A"
      bColor="#2563EB"
      xTitle="设备 B 的状态 Y（0 正常，1 故障）"
      ariaLabel="条件分布与边缘分布对比"
    />
  );
}

function renderFigure(id: Phase10FigureId) {
  switch (id) {
    case "week-scatter":
      return <WeekScatter />;
    case "profit-bars":
      return <ProfitBars />;
    case "fault-heatmap":
      return (
        <JointHeatmap
          table={FAULT_TABLE}
          formatX={(v) => `X=${v}（A ${v === 0 ? "正常" : "故障"}）`}
          formatY={(v) => `Y=${v}（B ${v === 0 ? "正常" : "故障"}）`}
          ariaLabel="设备故障联合概率热力图"
        />
      );
    case "fault-bars":
      return <FaultBars />;
    case "region-plane":
      return <RegionFixed />;
    case "cdf-steps":
      return <CdfFixed />;
    case "margin-sums":
      return <JointHeatmap table={FAULT_TABLE} showSums highlightRow={0} ariaLabel="联合概率热力图与行和列和" />;
    case "marginal-bars":
      return <MarginalBars />;
    case "conditional-rows":
      return <JointHeatmap table={FAULT_TABLE} showSums highlightRow={0} ariaLabel="已知 X=0 时所在的行" />;
    case "cond-vs-marginal":
      return <CondVsMarginal />;
    default:
      return null;
  }
}

interface Phase10FigureProps {
  figure: Phase10FigureData;
  index: number;
}

/** 教学配图：每张图都由真实的计算函数和数据生成 */
export function Phase10Figure({ figure, index }: Phase10FigureProps) {
  return (
    <figure className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
      <h3 className="text-base font-semibold text-[#0F172A]">
        图 {index}：<RichText text={figure.title} />
      </h3>
      {renderFigure(figure.id)}
      <figcaption className="text-sm leading-7 text-[#475569]">
        <RichText text={figure.caption} />
      </figcaption>
    </figure>
  );
}
