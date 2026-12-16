"use client";

import { useState } from "react";
import { RichText } from "../../phase02/components/RichText";
import { DailyBarChart } from "../charts/DailyBarChart";
import { FrequencyBarChart } from "../charts/FrequencyBarChart";
import { ProbBarChart } from "../charts/ProbBarChart";
import { StepCdfChart } from "../charts/StepCdfChart";
import { VarianceCurve } from "../charts/VarianceCurve";
import type { Phase04Figure as Phase04FigureData, Phase04FigureId } from "../types";
import {
  DEFAULT_SALES_PROBS,
  FAULT_RECORD,
  SALES_COUNT_VALUES,
  WEEK_SALES,
  countValues,
  fmt,
  sum,
} from "../utils/random";
import { DiscreteContinuous } from "./DiscreteContinuous";
import { ProbTotalBar } from "./ProbTotalBar";
import { RandomMapping } from "./RandomMapping";

const SALES_LABELS = SALES_COUNT_VALUES.map((v) => `${v} 件`);

function ClickablePmf() {
  const [selected, setSelected] = useState<number | null>(2);
  return (
    <div className="space-y-2">
      <ProbBarChart
        labels={SALES_LABELS}
        probs={[...DEFAULT_SALES_PROBS]}
        selectedIndex={selected}
        onSelect={setSelected}
        xTitle="销售数量 X"
        ariaLabel="销售数量的概率分布列柱状图"
      />
      <p className="text-sm text-[#334155]" role="status">
        {selected === null
          ? "点击任意一根柱子，查看对应的概率。"
          : `点击的柱子：P(X=${SALES_COUNT_VALUES[selected]}) = ${fmt(DEFAULT_SALES_PROBS[selected], 2)}`}
      </p>
    </div>
  );
}

function PmfVsCdf() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[#0F172A]">分布列 P(X=x)：每个取值“单独”的概率</p>
        <ProbBarChart
          labels={SALES_LABELS}
          probs={[...DEFAULT_SALES_PROBS]}
          xTitle="销售数量 X"
          height={260}
          ariaLabel="分布列柱状图"
        />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[#0F172A]">分布函数 F(x)=P(X≤x)：累计到 x 为止的概率</p>
        <StepCdfChart
          values={SALES_COUNT_VALUES}
          probs={DEFAULT_SALES_PROBS}
          height={260}
          ariaLabel="分布函数阶梯图"
        />
      </div>
    </div>
  );
}

function renderFigure(id: Phase04FigureId) {
  switch (id) {
    case "sales-days":
      return (
        <DailyBarChart
          data={WEEK_SALES.map((d) => ({ label: d.day, sales: d.sales }))}
          average={sum(WEEK_SALES.map((d) => d.sales)) / WEEK_SALES.length}
          xTitle="星期"
          ariaLabel="便利店周一到周五销售额柱状图"
        />
      );
    case "random-mapping":
      return <RandomMapping />;
    case "fault-days": {
      const counts = countValues(FAULT_RECORD, 4);
      return (
        <FrequencyBarChart
          data={counts.map((c, k) => ({ label: `${k} 次`, actual: c / FAULT_RECORD.length }))}
          xTitle="一天的故障次数 X"
          actualName="20 天中的频率"
          ariaLabel="20 天故障次数频率柱状图"
        />
      );
    }
    case "discrete-continuous":
      return <DiscreteContinuous />;
    case "pmf-bar":
      return <ClickablePmf />;
    case "prob-total-bar":
      return <ProbTotalBar />;
    case "pmf-vs-cdf":
      return <PmfVsCdf />;
    case "bernoulli-bars":
      return (
        <ProbBarChart
          labels={["X=0 不合格", "X=1 合格"]}
          probs={[0.05, 0.95]}
          colors={["#EF4444", "#22C55E"]}
          xTitle="检测结果"
          height={240}
          ariaLabel="伯努利分布：不合格 0.05，合格 0.95"
        />
      );
    case "variance-curve":
      return <VarianceCurve />;
    default:
      return null;
  }
}

interface Phase04FigureProps {
  figure: Phase04FigureData;
  index: number;
}

export function Phase04Figure({ figure, index }: Phase04FigureProps) {
  return (
    <figure className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
      <figcaption className="space-y-1">
        <p className="text-base font-semibold text-[#0F172A]">
          图 {index}：<RichText text={figure.title} />
        </p>
        <p className="text-sm leading-6 text-[#64748B]">
          <RichText text={figure.caption} />
        </p>
      </figcaption>
      {renderFigure(figure.id)}
    </figure>
  );
}

/** 第 3 节“观察实际数据”中单独使用的图表（无标题卡片） */
export function Phase04InlineFigure({ id }: { id: Phase04FigureId }) {
  return <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">{renderFigure(id)}</div>;
}
