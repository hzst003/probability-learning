"use client";

import { useMemo, useState } from "react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { DistChart } from "../charts/DistChart";
import type { Phase05Figure as Phase05FigureData, Phase05FigureId } from "../types";
import {
  binomialMean,
  binomialPmfArray,
  binomialVariance,
  fmtNum,
  geometricMean,
  geometricPmfArray,
  geometricSurvival,
  hypergeomMean,
  hypergeomPmfArray,
  hypergeomVariance,
  poissonPmfArray,
  visibleRange,
  withReplacementPmfArray,
} from "../utils/discrete";

function BinomialShapes() {
  const [percent, setPercent] = useState(80);
  const n = 20;
  const p = percent / 100;
  const pmf = useMemo(() => binomialPmfArray(n, p), [p]);
  const [lo, hi] = visibleRange(pmf, 1e-4);
  return (
    <div className="space-y-3">
      <SliderField label="每件产品的合格率 p（检测 n=20 件）" value={percent} min={0} max={100} step={5} format={(v) => `${v}%`} onChange={setPercent} />
      <DistChart
        labels={Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i))}
        theory={pmf.slice(lo, hi + 1)}
        xTitle="合格数量 k"
        referenceIndex={Math.round(binomialMean(n, p)) - lo >= 0 && Math.round(binomialMean(n, p)) <= hi ? Math.round(binomialMean(n, p)) - lo : null}
        referenceLabel={`E(X)=${fmtNum(binomialMean(n, p), 1)}`}
        ariaLabel={`二项分布 B(20, ${p}) 概率图`}
      />
      <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm leading-7 text-[#334155]" role="status">
        p={fmtNum(p, 2)} 时：E(X)=np={fmtNum(binomialMean(n, p), 2)}，D(X)=np(1−p)={fmtNum(binomialVariance(n, p), 2)}。
        p 越接近 0.5，分布越“胖”（波动大）；p 接近 0 或 1，分布集中在一端。
      </p>
    </div>
  );
}

function GeometricWaiting() {
  const [percent, setPercent] = useState(30);
  const p = percent / 100;
  const maxK = 15;
  const pmf = useMemo(() => geometricPmfArray(p, maxK), [p]);
  const mean = geometricMean(p);
  return (
    <div className="space-y-3">
      <SliderField label="每次检测的成功概率 p" value={percent} min={5} max={100} step={5} format={(v) => `${v}%`} onChange={setPercent} />
      <DistChart
        labels={Array.from({ length: maxK }, (_, i) => String(i + 1))}
        theory={pmf}
        xTitle="首次成功的检测次数 k"
        referenceIndex={mean <= maxK ? Math.round(mean) - 1 : null}
        referenceLabel={`E(X)=${fmtNum(mean, 2)}`}
        ariaLabel={`几何分布 G(${p}) 概率图`}
      />
      <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm leading-7 text-[#334155]" role="status">
        p={fmtNum(p, 2)}：平均等待 1/p={fmtNum(mean, 2)} 次；{maxK} 次内仍未成功的概率是 {fmtNum(geometricSurvival(p, maxK), 4)}。
        几何分布的概率一直递减：第 1 次成功最可能。
      </p>
    </div>
  );
}

function HyperVsBinomial() {
  const [n, setN] = useState(10);
  const params = { N: 100, K: 10, n };
  const hyper = hypergeomPmfArray(params);
  const binom = withReplacementPmfArray(params);
  const [lo, hi] = visibleRange(hyper, 1e-4);
  const hiShow = Math.max(hi, visibleRange(binom, 1e-4)[1]);
  return (
    <div className="space-y-3">
      <SliderField label="抽样数量 n（总体 N=100，不合格 K=10）" value={n} min={1} max={40} step={1} format={(v) => `${v} 件`} onChange={setN} />
      <DistChart
        labels={Array.from({ length: hiShow - lo + 1 }, (_, i) => String(lo + i))}
        theory={hyper.slice(lo, hiShow + 1)}
        simulated={binom.slice(lo, hiShow + 1)}
        theoryName="不放回（超几何）"
        simulatedName="有放回（二项）"
        xTitle="抽到的不合格数量 k"
        ariaLabel="超几何分布与二项分布对比"
      />
      <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm leading-7 text-[#334155]" role="status">
        两者期望都是 nK/N={fmtNum(hypergeomMean(params), 2)}；方差：不放回 {fmtNum(hypergeomVariance(params), 3)}，
        有放回 {fmtNum(n * 0.1 * 0.9, 3)}。抽样数量 n 相对总体越大，两者差别越明显。
      </p>
    </div>
  );
}

function PoissonShapes() {
  const [lambda, setLambda] = useState(4);
  const pmf = useMemo(() => poissonPmfArray(lambda), [lambda]);
  const [lo, hi] = visibleRange(pmf, 1e-4);
  return (
    <div className="space-y-3">
      <SliderField label="平均次数 λ" value={lambda} min={0.5} max={20} step={0.5} format={(v) => `${v}`} onChange={setLambda} />
      <DistChart
        labels={Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i))}
        theory={pmf.slice(lo, hi + 1)}
        xTitle="事件次数 k"
        referenceIndex={Math.round(lambda) >= lo && Math.round(lambda) <= hi ? Math.round(lambda) - lo : null}
        referenceLabel={`λ=${lambda}`}
        ariaLabel={`泊松分布 Poisson(${lambda}) 概率图`}
      />
      <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm leading-7 text-[#334155]" role="status">
        λ={lambda} 时期望和方差都等于 {lambda}。λ 很小时分布紧靠 0 并向右拖尾；λ 变大后越来越对称。
      </p>
    </div>
  );
}

const MAP_ROWS: { q: string; a: string; model: string; tone: string }[] = [
  { q: "统计的是固定时间 / 空间区间内的事件次数？", a: "是 → 平均发生率 λ", model: "泊松分布", tone: "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]" },
  { q: "不放回地从有限总体中抽取固定数量？", a: "是 → N、K、n", model: "超几何分布", tone: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]" },
  { q: "一直重复，直到第一次成功就停止？", a: "是 → 成功概率 p", model: "几何分布", tone: "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]" },
  { q: "固定次数 n 的独立试验，数成功次数？", a: "是 → n、p", model: "二项分布", tone: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]" },
];

function ModelMap() {
  return (
    <ol className="space-y-2">
      {MAP_ROWS.map((row, index) => (
        <li key={row.model} className={`flex flex-col gap-1 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${row.tone}`}>
          <span className="text-sm leading-6">
            <span className="mr-2 font-bold">{index + 1}.</span>
            {row.q}
          </span>
          <span className="text-sm font-semibold">
            {row.a}，选 {row.model}
          </span>
        </li>
      ))}
      <li className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm leading-6 text-[#475569]">
        按顺序检查，第一个回答“是”的就是首选模型；如果都不符合，说明这些模型都不适用，需要重新审视问题的结构。
      </li>
    </ol>
  );
}

function renderFigure(id: Phase05FigureId) {
  switch (id) {
    case "binomial-shapes":
      return <BinomialShapes />;
    case "geometric-waiting":
      return <GeometricWaiting />;
    case "hyper-vs-binomial":
      return <HyperVsBinomial />;
    case "poisson-shapes":
      return <PoissonShapes />;
    case "model-map":
      return <ModelMap />;
    default:
      return null;
  }
}

interface Phase05FigureProps {
  figure: Phase05FigureData;
  index: number;
}

export function Phase05Figure({ figure, index }: Phase05FigureProps) {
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

/** “观察实际数据”一节中单独使用的图表（无标题卡片） */
export function Phase05InlineFigure({ id }: { id: Phase05FigureId }) {
  return <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">{renderFigure(id)}</div>;
}
