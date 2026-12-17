"use client";

import { useMemo, useState } from "react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { DensityChart } from "../charts/DensityChart";
import type { Phase06Figure as Phase06FigureData, Phase06FigureId } from "../types";
import {
  areaBetween,
  clamp,
  expConditionalSurvival,
  expPdf,
  expSurvival,
  fnum,
  fpct,
  makeDensity,
  uniformProb,
} from "../utils/continuous";
import { DiscreteContinuousCompare } from "./DiscreteContinuousCompare";

/** 点的概率为 0：区间越缩越窄，概率趋向 0 */
function PointZero() {
  const [x, setX] = useState(500);
  const model = useMemo(() => makeDensity({ kind: "bell", mu: 500, sigma: 0.5 }), []);
  const widths = [1, 0.1, 0.01, 0.001, 0.0001, 0.000001];
  const rows = widths.map((w) => ({ w, p: areaBetween(model, x - w / 2, x + w / 2) }));
  const maxP = Math.max(...rows.map((r) => r.p), 1e-12);
  return (
    <div className="space-y-3">
      <SliderField label="选定的精确重量 x" value={x} min={499} max={501} step={0.01} format={(v) => `${v.toFixed(2)} 克`} onChange={setX} />
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.w} className="grid grid-cols-[7rem_1fr_6.5rem] items-center gap-3 text-sm">
            <span className="tabular-nums text-[#334155]">宽度 {row.w} 克</span>
            <span className="h-3 overflow-hidden rounded-full bg-[#E2E8F0]">
              <span className="block h-full rounded-full bg-[#2563EB]" style={{ width: `${Math.max((row.p / maxP) * 100, 0.5)}%` }} />
            </span>
            <span className="text-right font-semibold tabular-nums text-[#1D4ED8]">{row.p.toExponential(2)}</span>
          </li>
        ))}
      </ul>
      <Notice tone="blue">
        <RichText text={`以 $x=${x.toFixed(2)}$ 克为中心的区间越窄，概率越小，宽度趋向 0 时概率趋向 0：$P(X=${x.toFixed(2)})=0$。注意：概率为 0 不等于“不可能出现”，只是在连续模型里，单个点没有面积。`} />
      </Notice>
    </div>
  );
}

/** 密度不是概率：窄区间上的均匀分布，密度可以远大于 1，但面积永远等于 1 */
function DensityVsProbability() {
  const [width, setWidth] = useState(0.5);
  const model = useMemo(() => makeDensity({ kind: "uniform", a: 0, b: width }), [width]);
  const [c, setC] = useState(0.1);
  const d = Math.min(c + 0.1, width);
  return (
    <div className="space-y-3">
      <SliderField
        label="区间长度 b − a（均匀分布 U(0, b−a)）"
        value={width}
        min={0.2}
        max={10}
        step={0.1}
        format={(v) => `${v.toFixed(1)}`}
        onChange={(v) => {
          setWidth(v);
          setC((prev) => clamp(prev, 0, Math.max(v - 0.1, 0)));
        }}
      />
      <DensityChart
        model={model}
        range={[c, d]}
        shadeColor="#F59E0B"
        step={0.05}
        xLabel="x"
        yLabel="密度 f(x)"
        yMax={Math.max(model.peak * 1.2, 1.2)}
        ariaLabel={`均匀分布 U(0, ${width}) 的密度曲线`}
      />
      <SliderField label="橙色小窗口的位置（窗口宽 0.1）" value={c} min={0} max={Math.max(width - 0.1, 0.1)} step={0.05} format={(v) => v.toFixed(2)} onChange={setC} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="密度的高度 f(x)" value={fnum(model.peak, 3)} tone={model.peak > 1 ? "orange" : "blue"} hint={model.peak > 1 ? "大于 1，但不是概率" : "密度"} />
        <StatCard label="橙色窗口的概率（面积）" value={fnum(uniformProb(0, width, c, d), 4)} tone="green" hint={`高 × 宽 = ${fnum(model.peak, 3)} × ${fnum(d - c, 2)}`} />
        <StatCard label="整个矩形的面积" value={fnum(areaBetween(model, 0, width), 4)} tone="green" hint="总概率永远是 1" />
      </div>
    </div>
  );
}

/** 面积就是概率：产品重量合格范围 499~501 克 */
function AreaProbability() {
  const model = useMemo(() => makeDensity({ kind: "bell", mu: 500, sigma: 0.5 }), []);
  const [range, setRange] = useState<[number, number]>([499, 501]);
  const p = areaBetween(model, range[0], range[1]);
  return (
    <div className="space-y-3">
      <DensityChart
        model={model}
        range={range}
        onRangeChange={(a, b) => setRange([a, b])}
        step={0.01}
        xLabel="重量 x（克）"
        yLabel="密度 f(x)"
        ariaLabel="产品重量密度曲线，拖动 a、b 改变阴影面积"
      />
      <Notice tone="green">
        <RichText text={`重量在 ${fnum(range[0], 2)} ~ ${fnum(range[1], 2)} 克之间的概率 = 阴影面积 = ${fnum(p, 4)}（${fpct(p, 2)}）。这里的钟形密度只是预告，正态分布将在第 36 课正式学习。`} />
      </Notice>
    </div>
  );
}

function UniformRectangle() {
  const model = useMemo(() => makeDensity({ kind: "uniform", a: 0, b: 10 }), []);
  const [range, setRange] = useState<[number, number]>([3, 7]);
  const p = uniformProb(0, 10, range[0], range[1]);
  return (
    <div className="space-y-3">
      <DensityChart
        model={model}
        range={range}
        onRangeChange={(a, b) => setRange([a, b])}
        step={0.1}
        xLabel="等待时间 x（分钟）"
        yLabel="密度 f(x)"
        ariaLabel="均匀分布 U(0,10) 的矩形面积"
      />
      <Notice tone="blue">
        <RichText text={`阴影是一个矩形：宽 ${fnum(Math.max(range[1], range[0]) - Math.min(range[0], range[1]), 1)}，高 $\\dfrac{1}{10}=0.1$，面积 = 宽 × 高 = ${fnum(p, 3)}。这就是 $P(c\\leq X\\leq d)=\\dfrac{d-c}{b-a}$。`} />
      </Notice>
    </div>
  );
}

const CURVE_RATES = [0.25, 0.5, 1] as const;

function ExponentialCurve() {
  const [lambda, setLambda] = useState<number>(0.5);
  const model = useMemo(() => makeDensity({ kind: "exponential", lambda }), [lambda]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="选择 λ">
        {CURVE_RATES.map((value) => (
          <Chip key={value} active={lambda === value} onClick={() => setLambda(value)}>
            λ={value}
          </Chip>
        ))}
      </div>
      <DensityChart
        model={model}
        range={[0, 1]}
        shadeColor="#34D399"
        markers={[{ x: 1 / lambda, label: `E(X)=${fnum(1 / lambda, 1)}` }]}
        xLabel="等待时间 x（小时）"
        yLabel="密度 f(x)"
        ariaLabel={`指数分布 Exp(${lambda}) 密度曲线`}
      />
      <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm leading-7 text-[#334155]" role="status">
        <RichText text={`$\\lambda=${lambda}$：曲线从 $f(0)=\\lambda=${lambda}$ 开始，单调下降；绿色是“1 小时内发生故障”的概率 $1-e^{-${lambda}}=${fnum(1 - Math.exp(-lambda), 4)}$。λ 越大，曲线起点越高、下降越快，平均等待 $1/\\lambda=${fnum(1 / lambda, 1)}$ 小时越短。`} />
      </p>
    </div>
  );
}

function Memoryless() {
  const lambda = 0.5;
  const [s, setS] = useState(2);
  const model = useMemo(() => makeDensity({ kind: "exponential", lambda }), []);
  const u = 1;
  const base = expPdf(lambda, u);
  const shifted = expPdf(lambda, s + u) / expSurvival(lambda, s);
  return (
    <div className="space-y-3">
      <SliderField label="设备已经无故障运行 s" value={s} min={0} max={8} step={0.5} format={(v) => `${v.toFixed(1)} 小时`} onChange={setS} />
      <DensityChart
        model={model}
        range={[s, model.support[1]]}
        shadeColor="#FB923C"
        xLabel="时间 x（小时）"
        yLabel="f(x)"
        ariaLabel="指数分布无记忆性：已运行 s 小时之后的剩余曲线"
      />
      <Notice tone="blue">
        <RichText text={`橙色部分是“已经运行了 ${fnum(s, 1)} 小时”之后剩下的可能性，总面积是 $P(X>${fnum(s, 1)})=${fnum(expSurvival(lambda, s), 4)}$。把它放大 $1/P(X>s)$ 倍重新归一化后，它的形状和从 0 开始的整条曲线完全一样：再运行 1 小时的条件密度 $\\dfrac{f(s+1)}{P(X>s)}=${fnum(shifted, 4)}$，与全新设备的 $f(1)=${fnum(base, 4)}$ 相同；条件概率 $P(X>s+1\\mid X>s)=${fnum(expConditionalSurvival(lambda, s, 1), 4)}=P(X>1)$。`} />
      </Notice>
    </div>
  );
}

function renderFigure(id: Phase06FigureId) {
  switch (id) {
    case "discrete-continuous":
      return <DiscreteContinuousCompare />;
    case "point-zero":
      return <PointZero />;
    case "density-vs-probability":
      return <DensityVsProbability />;
    case "area-probability":
      return <AreaProbability />;
    case "uniform-rectangle":
      return <UniformRectangle />;
    case "exponential-curve":
      return <ExponentialCurve />;
    case "memoryless":
      return <Memoryless />;
    default:
      return null;
  }
}

interface Phase06FigureProps {
  figure: Phase06FigureData;
  index: number;
}

export function Phase06Figure({ figure, index }: Phase06FigureProps) {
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
export function Phase06InlineFigure({ id }: { id: Phase06FigureId }) {
  return <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">{renderFigure(id)}</div>;
}
