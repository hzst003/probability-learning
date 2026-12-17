"use client";

import "katex/dist/katex.min.css";
import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { RefreshCw } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { DensityChart } from "../../phase06/charts/DensityChart";
import { HistogramChart } from "../../phase06/charts/HistogramChart";
import { makeDensity } from "../../phase06/utils/continuous";
import { NormalChart } from "../charts/NormalChart";
import { PassSigmaChart } from "../charts/PassSigmaChart";
import type { Phase07Figure as Phase07FigureData, Phase07FigureId } from "../types";
import {
  clamp,
  createSeededRng,
  fnum,
  fpct,
  histogram,
  makeNormalModel,
  normalCdf,
  normalIntervalProb,
  normalPdf,
  normalQuantile,
  simpson,
  standardNormals,
  standardPdf,
  standardQuantile,
  toRaw,
  zScore,
} from "../utils/normal";

/* ------------------------------------------------------------------ */
/* 第 36 课                                                             */
/* ------------------------------------------------------------------ */

/** 1000 件产品的重量直方图 */
function WeightHistogram() {
  const [seed, setSeed] = useState(1000);
  const [view, setView] = useState<"count" | "density">("count");
  const N = 1000;
  const xs = useMemo(() => toRaw(standardNormals(N, createSeededRng(seed)), 500, 2), [seed]);
  const bins = useMemo(() => histogram(xs, 494, 506, 24), [xs]);
  const near = xs.filter((x) => Math.abs(x - 500) <= 2).length;
  const far = xs.filter((x) => Math.abs(x - 500) > 4).length;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="纵轴含义">
        <Chip active={view === "count"} onClick={() => setView("count")}>
          频数（产品件数）
        </Chip>
        <Chip active={view === "density"} onClick={() => setView("density")}>
          频率密度 + 理论曲线
        </Chip>
        <ActionButton onClick={() => setSeed(Math.floor(Math.random() * 4294967295))}>
          <RefreshCw className="h-4 w-4" />
          再测一批 1000 件
        </ActionButton>
      </div>
      <HistogramChart
        bins={bins}
        mode={view}
        theory={view === "density" ? (x) => normalPdf(x, 500, 2) : undefined}
        theoryName="N(500, 2²) 理论曲线"
        highlight={[498, 502]}
        xTitle="产品重量（克，组中心）"
        ariaLabel="1000 件产品重量直方图"
      />
      <p className="text-sm leading-7 text-[#475569]">
        深蓝色柱子是 498~502 克（500 ± 2 克）。这批 1000 件产品里，落在 500 ± 2 克内的有 <span className="font-semibold text-[#1D4ED8]">{near}</span> 件，
        偏离超过 4 克的只有 <span className="font-semibold text-[#991B1B]">{far}</span> 件：偏离越远，产品越少。
      </p>
    </div>
  );
}

/** 一步一步构造正态密度 */
function BellBuild() {
  const [step, setStep] = useState(1);
  const [sigma, setSigma] = useState(2);
  const mu = 500;
  const lo = mu - 3.5 * sigma;
  const hi = mu + 3.5 * sigma;
  const s2 = 2 * sigma * sigma;
  const penalty = (x: number) => ((x - mu) * (x - mu)) / s2;
  const g = (x: number) => Math.exp(-penalty(x));
  const f = (x: number) => normalPdf(x, mu, sigma);
  const area = simpson(g, mu - 12 * sigma, mu + 12 * sigma, 4000);

  const steps = [
    { label: "① 偏离惩罚", fn: penalty, yMax: 6.5, tex: "\\dfrac{(x-\\mu)^2}{2\\sigma^2}", note: "离 μ 越远，这个值越大；在 x=μ 处最小（等于 0），而且 μ 左右对称。", color: "#7C3AED" },
    { label: "② 取负指数", fn: g, yMax: 1.15, tex: "e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}", note: "把“惩罚”翻成“可能性”：偏离为 0 时最大（值为 1），偏离越大越接近 0，但永远大于 0。曲线已经是钟形。", color: "#2563EB" },
    { label: "③ 调整高度", fn: f, yMax: normalPdf(mu, mu, sigma) * 1.2, tex: "\\dfrac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}", note: `第 ② 步曲线下的总面积是 $\\sigma\\sqrt{2\\pi}=${fnum(area, 4)}$，不是 1。乘上 $\\dfrac{1}{\\sigma\\sqrt{2\\pi}}$ 让总面积刚好等于 1，成为合法的密度函数。`, color: "#1D4ED8" },
  ];
  const current = steps[step - 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="构造步骤">
        {steps.map((item, i) => (
          <Chip key={item.label} active={step === i + 1} onClick={() => setStep(i + 1)}>
            {item.label}
          </Chip>
        ))}
      </div>
      <SliderField label="标准差 σ" value={sigma} min={1} max={4} step={0.5} format={(v) => `${v.toFixed(1)} 克`} onChange={setSigma} />
      <NormalChart
        xMin={lo}
        xMax={hi}
        yMax={current.yMax}
        curves={[{ fn: current.fn, color: current.color }]}
        markers={[{ x: mu, label: "μ=500", color: "#475569", align: "middle" }]}
        xLabel="产品重量 x（克）"
        yLabel={step === 1 ? "偏离惩罚" : step === 2 ? "e^(−惩罚)" : "f(x)"}
        ariaLabel={`构造正态密度第 ${step} 步`}
        showLegend={false}
      />
      <div className="overflow-x-auto rounded-xl border border-[#BFDBFE] bg-white px-3 py-1">
        <BlockMath math={current.tex} />
      </div>
      <Notice tone="blue">
        <RichText text={current.note} />
      </Notice>
    </div>
  );
}

/** μ、σ 对曲线的影响 */
function MuSigmaCompare() {
  const [mode, setMode] = useState<"mu" | "sigma">("sigma");
  const sets =
    mode === "mu"
      ? [
          { mu: 498, sigma: 2, color: "#7C3AED" },
          { mu: 500, sigma: 2, color: "#1D4ED8" },
          { mu: 502, sigma: 2, color: "#EA580C" },
        ]
      : [
          { mu: 500, sigma: 1, color: "#7C3AED" },
          { mu: 500, sigma: 2, color: "#1D4ED8" },
          { mu: 500, sigma: 4, color: "#EA580C" },
        ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="改变哪个参数">
        <Chip active={mode === "sigma"} onClick={() => setMode("sigma")}>
          只改变 σ（位置不变，宽窄变化）
        </Chip>
        <Chip active={mode === "mu"} onClick={() => setMode("mu")}>
          只改变 μ（形状不变，左右平移）
        </Chip>
      </div>
      <NormalChart
        xMin={488}
        xMax={512}
        yMax={0.45}
        curves={sets.map((s) => ({ fn: (x: number) => normalPdf(x, s.mu, s.sigma), color: s.color, label: `μ=${s.mu}，σ=${s.sigma}（最高点 ${fnum(normalPdf(s.mu, s.mu, s.sigma), 3)}）` }))}
        markers={sets.map((s) => ({ x: s.mu, color: s.color, dashed: true }))}
        xLabel="产品重量 x（克）"
        yLabel="f(x)"
        ariaLabel="不同 μ 或 σ 的正态曲线比较"
        readout={(x) => `x = ${fnum(x, 2)} 克：${sets.map((s) => `f=${fnum(normalPdf(x, s.mu, s.sigma), 4)}`).join("；")}`}
      />
      <p className="text-sm leading-7 text-[#475569]">
        {mode === "sigma"
          ? "σ 越大，数据越分散，曲线越宽越矮；σ 越小，数据越集中，曲线越窄越高。三条曲线下面的面积都等于 1：变宽的代价就是变矮。"
          : "μ 只决定曲线中心在哪里：三条曲线形状完全一样，只是整体向左或向右平移。"}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 37 课                                                             */
/* ------------------------------------------------------------------ */

const RW = 640;
const RULER_L = 70;
const RULER_R = 600;
const zx = (z: number) => RULER_L + ((clamp(z, -4, 4) + 4) / 8) * (RULER_R - RULER_L);

/** “同一把尺子”：Z 刻度把两条生产线的重量对齐 */
function ZRuler() {
  const [xA, setXA] = useState(504);
  const [xB, setXB] = useState(1008);
  const lines = [
    { name: "生产线 A", mu: 500, sigma: 2, x: xA, y: 62, color: "#2563EB", digits: 0 },
    { name: "生产线 B", mu: 1000, sigma: 4, x: xB, y: 218, color: "#EA580C", digits: 0 },
  ];
  const zs = [-3, -2, -1, 0, 1, 2, 3];
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <SliderField label="生产线 A 产品重量（克）" value={xA} min={492} max={508} step={0.5} format={(v) => `${v.toFixed(1)} 克`} onChange={setXA} />
        <SliderField label="生产线 B 产品重量（克）" value={xB} min={984} max={1016} step={1} format={(v) => `${v.toFixed(0)} 克`} onChange={setXB} />
      </div>
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-1">
        <svg viewBox={`0 0 ${RW} 290`} role="img" aria-label="两条生产线的重量刻度与 Z 刻度对齐" className="h-auto w-full" style={{ minWidth: 360 }}>
          {/* Z 刻度 */}
          <line x1={RULER_L} x2={RULER_R} y1={140} y2={140} stroke="#0F172A" strokeWidth={2} />
          <text x={RULER_L - 8} y={144} textAnchor="end" fontSize="12" fontWeight="700" fill="#0F172A">
            Z
          </text>
          {zs.map((z) => (
            <g key={z}>
              <line x1={zx(z)} x2={zx(z)} y1={134} y2={146} stroke="#0F172A" />
              <text x={zx(z)} y={162} textAnchor="middle" fontSize="12" fill="#0F172A">
                {z}
              </text>
              <line x1={zx(z)} x2={zx(z)} y1={74} y2={206} stroke="#E2E8F0" strokeDasharray="3 3" />
            </g>
          ))}
          {lines.map((line, index) => {
            const z = zScore(line.x, line.mu, line.sigma);
            const px = zx(z);
            const above = index === 0;
            return (
              <g key={line.name}>
                <line x1={RULER_L} x2={RULER_R} y1={line.y + 12} y2={line.y + 12} stroke={line.color} strokeWidth={2} />
                <text x={RULER_L - 8} y={line.y + 16} textAnchor="end" fontSize="11" fontWeight="700" fill={line.color}>
                  {above ? "A" : "B"}
                </text>
                {zs.map((tick) => (
                  <g key={tick}>
                    <line x1={zx(tick)} x2={zx(tick)} y1={line.y + 6} y2={line.y + 18} stroke={line.color} />
                    <text x={zx(tick)} y={above ? line.y - 2 : line.y + 34} textAnchor="middle" fontSize="11" fill={line.color}>
                      {fnum(line.mu + tick * line.sigma, 0)}
                    </text>
                  </g>
                ))}
                <line x1={px} x2={px} y1={line.y + 12} y2={140} stroke={line.color} strokeWidth={2} strokeDasharray="5 3" />
                <circle cx={px} cy={line.y + 12} r={7} fill={line.color} stroke="#FFFFFF" strokeWidth={2} />
                <circle cx={px} cy={140} r={5} fill={line.color} stroke="#FFFFFF" strokeWidth={2} />
                <text x={clamp(px, 120, RW - 120)} y={above ? line.y - 22 : line.y + 58} textAnchor="middle" fontSize="12" fontWeight="700" fill={line.color}>
                  {line.name}：{fnum(line.x, 1)} 克，Z = {fnum(z, 2)}
                </text>
              </g>
            );
          })}
          <text x={RULER_R} y={282} textAnchor="end" fontSize="11" fill="#64748B">
            上下两把尺子是各自的重量（克），中间是共同的 Z 刻度
          </text>
        </svg>
      </div>
      <p className="text-sm leading-7 text-[#475569]">
        A 的刻度每格 2 克，B 的刻度每格 4 克，但两把尺子上同一个 Z 位置对应“离平均值同样多个标准差”。拖动滑块，让两个点落在同一条竖线上，就是两件产品相对偏离程度相同。
      </p>
    </div>
  );
}

/** 标准化分步：原始 → 平移 → 缩放 */
function StandardizeSteps() {
  const [lineId, setLineId] = useState<"A" | "B">("A");
  const [step, setStep] = useState(0);
  const line = lineId === "A" ? { mu: 500, sigma: 2, x: 504 } : { mu: 1000, sigma: 4, x: 1008 };
  const { mu, sigma, x } = line;
  const defs = [
    {
      label: "原始重量 X",
      fn: (t: number) => normalPdf(t, mu, sigma),
      lo: mu - 4 * sigma,
      hi: mu + 4 * sigma,
      center: mu,
      pos: x,
      yMax: normalPdf(mu, mu, sigma) * 1.25,
      axis: "X（克）",
      text: `原始数据：$X\\sim N(${mu},${sigma}^2)$，中心在 ${mu}，每格宽度由 $\\sigma=${sigma}$ 决定；这件产品是 ${x} 克。`,
    },
    {
      label: "第 1 步：平移 X−μ",
      fn: (t: number) => normalPdf(t, 0, sigma),
      lo: -4 * sigma,
      hi: 4 * sigma,
      center: 0,
      pos: x - mu,
      yMax: normalPdf(0, 0, sigma) * 1.25,
      axis: "X−μ（克）",
      text: `减去平均值 $\\mu=${mu}$：整条曲线向左平移，中心变成 0。产品位置变成 $X-\\mu=${x - mu}$ 克（距平均值多少克）。形状、宽度没有变，$\\sigma$ 仍是 ${sigma}。`,
    },
    {
      label: "第 2 步：缩放 (X−μ)/σ",
      fn: standardPdf,
      lo: -4,
      hi: 4,
      center: 0,
      pos: (x - mu) / sigma,
      yMax: 0.46,
      axis: "Z = (X−μ)/σ",
      text: `再除以标准差 $\\sigma=${sigma}$：横轴被压缩成“多少个标准差”，曲线变成标准正态 $N(0,1)$。产品位置变成 $Z=\\dfrac{${x - mu}}{${sigma}}=${(x - mu) / sigma}$。`,
    },
  ];
  const cur = defs[step];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Chip active={lineId === "A"} onClick={() => setLineId("A")}>
          生产线 A（504 克）
        </Chip>
        <Chip active={lineId === "B"} onClick={() => setLineId("B")}>
          生产线 B（1008 克）
        </Chip>
        <span className="mx-1 hidden h-5 w-px bg-[#CBD5E1] sm:inline-block" />
        {defs.map((d, i) => (
          <Chip key={d.label} active={step === i} onClick={() => setStep(i)}>
            {d.label}
          </Chip>
        ))}
      </div>
      <NormalChart
        xMin={cur.lo}
        xMax={cur.hi}
        yMax={cur.yMax}
        curves={[{ fn: cur.fn, color: lineId === "A" ? "#2563EB" : "#EA580C" }]}
        markers={[{ x: cur.center, label: step === 0 ? `μ=${mu}` : "0", color: "#475569", align: "middle" }]}
        dots={[{ x: cur.pos, y: cur.fn(cur.pos), color: "#DC2626", label: fnum(cur.pos, 2) }]}
        xLabel={cur.axis}
        yLabel="密度"
        ariaLabel={`标准化过程：${cur.label}`}
        showLegend={false}
      />
      <Notice tone="blue">
        <RichText text={cur.text} />
      </Notice>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 38 课                                                             */
/* ------------------------------------------------------------------ */

/** 同一块面积在两套坐标轴上 */
function IntervalTwoAxes() {
  const [h, setH] = useState(4);
  const mu = 500;
  const sigma = 2;
  const z = h / sigma;
  const p = normalIntervalProb(mu, sigma, mu - h, mu + h);
  return (
    <div className="space-y-3">
      <SliderField label="合格范围半宽 h（500 ± h 克）" value={h} min={0.5} max={7} step={0.5} format={(v) => `±${v.toFixed(1)} 克`} onChange={setH} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1">
          <h5 className="text-sm font-semibold text-[#0F172A]">原始重量 X ∼ N(500, 2²)</h5>
          <NormalChart
            xMin={mu - 4.2 * sigma}
            xMax={mu + 4.2 * sigma}
            yMax={0.25}
            curves={[{ fn: (x) => normalPdf(x, mu, sigma), color: "#1D4ED8" }]}
            shades={[{ lo: mu - h, hi: mu + h, color: "#22C55E", opacity: 0.5 }]}
            markers={[
              { x: mu - h, label: `${fnum(mu - h, 1)}`, color: "#15803D", align: "end" },
              { x: mu + h, label: `${fnum(mu + h, 1)}`, color: "#15803D" },
            ]}
            xLabel="重量 x（克）"
            yLabel="f(x)"
            showLegend={false}
            ariaLabel="原始重量分布的合格区间面积"
          />
        </div>
        <div className="space-y-1">
          <h5 className="text-sm font-semibold text-[#0F172A]">标准化后 Z ∼ N(0, 1)</h5>
          <NormalChart
            xMin={-4.2}
            xMax={4.2}
            yMax={0.46}
            curves={[{ fn: standardPdf, color: "#1D4ED8" }]}
            shades={[{ lo: -z, hi: z, color: "#22C55E", opacity: 0.5 }]}
            markers={[
              { x: -z, label: `${fnum(-z, 2)}`, color: "#15803D", align: "end" },
              { x: z, label: `${fnum(z, 2)}`, color: "#15803D" },
            ]}
            xLabel="标准分数 z"
            yLabel="φ(z)"
            showLegend={false}
            ariaLabel="标准正态分布上的对应区间面积"
          />
        </div>
      </div>
      <Notice tone="green">
        <RichText text={`两张图里绿色面积完全相同：$P(${fnum(mu - h, 1)}\\leq X\\leq${fnum(mu + h, 1)})=P(${fnum(-z, 2)}\\leq Z\\leq${fnum(z, 2)})=${fnum(p, 4)}$（${fpct(p, 2)}）。标准化只是换了一套横轴刻度，面积（概率）不变。`} />
      </Notice>
    </div>
  );
}

function PassVsSigma() {
  const [sigma, setSigma] = useState(2);
  const pass = normalIntervalProb(500, sigma, 496, 504);
  return (
    <div className="space-y-3">
      <SliderField label="标准差 σ" value={sigma} min={0.3} max={6} step={0.1} format={(v) => `${v.toFixed(1)} 克`} onChange={setSigma} />
      <PassSigmaChart mu={500} lower={496} upper={504} sigma={sigma} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="z = 4/σ" value={fnum(4 / sigma, 3)} tone="blue" />
        <StatCard label="合格率" value={fpct(pass, 4)} tone="green" />
        <StatCard label="不合格率" value={fpct(1 - pass, 4)} tone="red" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 39 课                                                             */
/* ------------------------------------------------------------------ */

const TOP_CHOICES = [1, 5, 10, 25] as const;

function TopPercent() {
  const [top, setTop] = useState<number>(5);
  const [seed, setSeed] = useState(10000);
  const N = 10000;
  const xs = useMemo(() => toRaw(standardNormals(N, createSeededRng(seed)), 500, 2), [seed]);
  const bins = useMemo(() => histogram(xs, 494, 506, 24), [xs]);
  const threshold = normalQuantile(1 - top / 100, 500, 2) ?? 500;
  const count = xs.filter((x) => x > threshold).length;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="最高百分之几">
        <span className="text-sm text-[#475569]">找出最高：</span>
        {TOP_CHOICES.map((q) => (
          <Chip key={q} active={top === q} onClick={() => setTop(q)}>
            {q}%
          </Chip>
        ))}
        <ActionButton onClick={() => setSeed(Math.floor(Math.random() * 4294967295))}>
          <RefreshCw className="h-4 w-4" />
          重新生产 10000 件
        </ActionButton>
      </div>
      <HistogramChart bins={bins} mode="count" highlight={[threshold, 506]} xTitle="产品重量（克，组中心）" ariaLabel="10000 件产品重量直方图，最高部分高亮" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label={`最高 ${top}% 的重量分界值`} value={`${fnum(threshold, 3)} 克`} tone="red" hint={`= 第 ${100 - top} 百分位`} />
        <StatCard label="本批高于分界值的件数" value={`${count} 件`} tone="blue" hint={`理论约 ${Math.round((top / 100) * N)} 件`} />
        <StatCard label="占比" value={fpct(count / N, 2)} tone="green" hint={`理论 ${top}%`} />
      </div>
    </div>
  );
}

const CDF_CHOICES = [50, 75, 90, 95, 99] as const;

function CdfQuantile() {
  const [percent, setPercent] = useState<number>(95);
  const p = percent / 100;
  const xp = normalQuantile(p, 500, 2) ?? 500;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="累计概率">
        {CDF_CHOICES.map((value) => (
          <Chip key={value} active={percent === value} onClick={() => setPercent(value)}>
            F(x)={value / 100}
          </Chip>
        ))}
      </div>
      <NormalChart
        xMin={492}
        xMax={508}
        yMax={1.08}
        curves={[{ fn: (x) => normalCdf(x, 500, 2), color: "#1D4ED8", label: "分布函数 F(x)=P(X≤x)" }]}
        hLines={[{ y: p, label: `F(x)=${p}`, color: "#EA580C" }]}
        dots={[{ x: xp, y: p, color: "#DC2626", label: `x_p=${fnum(xp, 2)}` }]}
        markers={[{ x: 500, label: "μ", color: "#64748B", align: "middle" }]}
        xLabel="产品重量 x（克）"
        yLabel="F(x)"
        ariaLabel="分布函数曲线上由累计概率反查分位数"
        readout={(x) => `x = ${fnum(x, 2)} 克，F(x) = ${fnum(normalCdf(x, 500, 2), 4)}`}
      />
      <Notice tone="blue">
        <RichText text={`从纵轴出发：画水平线 $F(x)=${p}$，碰到曲线后垂直向下读横轴，得到 $x_{${p}}=${fnum(xp, 3)}$ 克。分位数就是分布函数的“反函数”：$x_p=F^{-1}(p)$。`} />
      </Notice>
    </div>
  );
}

function Quartiles() {
  const mu = 500;
  const sigma = 2;
  const q1 = normalQuantile(0.25, mu, sigma) ?? mu;
  const q2 = normalQuantile(0.5, mu, sigma) ?? mu;
  const q3 = normalQuantile(0.75, mu, sigma) ?? mu;
  const lo = mu - 4.2 * sigma;
  const hi = mu + 4.2 * sigma;
  const f = (x: number) => normalPdf(x, mu, sigma);
  return (
    <div className="space-y-3">
      <NormalChart
        xMin={lo}
        xMax={hi}
        yMax={f(mu) * 1.25}
        curves={[{ fn: f, color: "#1D4ED8" }]}
        shades={[
          { lo, hi: q1, color: "#93C5FD", opacity: 0.6, label: `最低 25%（< ${fnum(q1, 2)} 克）` },
          { lo: q1, hi: q2, color: "#86EFAC", opacity: 0.6, label: `25%~50%（${fnum(q1, 2)}~${fnum(q2, 2)} 克）` },
          { lo: q2, hi: q3, color: "#FDE68A", opacity: 0.7, label: `50%~75%（${fnum(q2, 2)}~${fnum(q3, 2)} 克）` },
          { lo: q3, hi, color: "#FDBA74", opacity: 0.7, label: `最高 25%（> ${fnum(q3, 2)} 克）` },
        ]}
        markers={[
          { x: q1, label: "Q1", color: "#475569", align: "end" },
          { x: q2, label: "中位数", color: "#475569", align: "middle" },
          { x: q3, label: "Q3", color: "#475569" },
        ]}
        xLabel="产品重量 x（克）"
        yLabel="f(x)"
        ariaLabel="四分位数把正态分布的面积分成四个 25%"
      />
      <p className="text-sm leading-7 text-[#475569]">
        四分位数把总面积 1 平均分成 4 份，每份 25%。因为正态分布对称，中位数就是平均值；Q1 与 Q3 到中位数的距离相等，都是 {fnum((standardQuantile(0.75) ?? 0) * sigma, 3)} 克（0.6745σ）。
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 40 课                                                             */
/* ------------------------------------------------------------------ */

function useThreeModels() {
  return useMemo(
    () => ({
      normal: makeNormalModel(500, 2),
      uniform: makeDensity({ kind: "uniform", a: 0, b: 10 }),
      exponential: makeDensity({ kind: "exponential", lambda: 0.5 }),
    }),
    [],
  );
}

function ThreeShapes() {
  const m = useThreeModels();
  return (
    <div className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
      <div className="space-y-1">
        <h5 className="text-sm font-semibold text-[#1D4ED8]">钟形：产品重量 N(500, 2²)</h5>
        <DensityChart model={m.normal} xLabel="重量（克）" minWidth={260} markers={[{ x: 500, label: "μ" }]} ariaLabel="正态分布曲线" />
      </div>
      <div className="space-y-1">
        <h5 className="text-sm font-semibold text-[#166534]">矩形：公交等待 U(0, 10)</h5>
        <DensityChart model={m.uniform} xLabel="等待时间（分钟）" minWidth={260} markers={[{ x: 5, label: "E(X)" }]} ariaLabel="均匀分布曲线" />
      </div>
      <div className="space-y-1">
        <h5 className="text-sm font-semibold text-[#9A3412]">递减：故障等待 Exp(0.5)</h5>
        <DensityChart model={m.exponential} xLabel="等待时间（小时）" minWidth={260} markers={[{ x: 2, label: "E(X)" }]} ariaLabel="指数分布曲线" />
      </div>
    </div>
  );
}

function MeanMedian() {
  const m = useThreeModels();
  const items = [
    { name: "正态 N(500, 2²)", model: m.normal, mean: 500, median: 500, unit: "克", color: "text-[#1D4ED8]" },
    { name: "均匀 U(0, 10)", model: m.uniform, mean: 5, median: 5, unit: "分钟", color: "text-[#166534]" },
    { name: "指数 Exp(0.5)", model: m.exponential, mean: 2, median: Math.LN2 / 0.5, unit: "小时", color: "text-[#9A3412]" },
  ];
  return (
    <div className="space-y-3">
      <div className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        {items.map((item) => (
          <div key={item.name} className="space-y-1">
            <h5 className={`text-sm font-semibold ${item.color}`}>{item.name}</h5>
            <DensityChart
              model={item.model}
              minWidth={260}
              xLabel={item.unit}
              markers={[
                { x: item.mean, label: "平均值", color: "#16A34A" },
                ...(Math.abs(item.mean - item.median) > 1e-9 ? [{ x: item.median, label: "中位数", color: "#7C3AED" }] : []),
              ]}
              ariaLabel={`${item.name}的平均值与中位数`}
            />
            <p className="text-xs leading-5 text-[#475569]">
              平均值 {fnum(item.mean, 3)}，中位数 {fnum(item.median, 3)}：{Math.abs(item.mean - item.median) < 1e-9 ? "两者重合，分布对称。" : "平均值被长长的右尾拉大，大于中位数，分布右偏。"}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function DecisionFlow() {
  const rows = [
    { q: "数据在哪个范围内取值？", a: "全体实数，围绕平均值对称波动，中间多两头少", r: "正态分布 N(μ, σ²)", c: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E3A8A]" },
    { q: "数据在有限区间内“等可能”吗？", a: "是，固定的 [a, b] 内每个位置机会均等", r: "均匀分布 U(a, b)", c: "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]" },
    { q: "是不是恒定速率下的等待时间？", a: "是，事件随机发生，取值非负，越短越常见", r: "指数分布 Exp(λ)", c: "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]" },
  ];
  return (
    <ol className="space-y-2">
      {rows.map((row, i) => (
        <li key={row.q} className={`rounded-xl border p-3 ${row.c}`}>
          <p className="text-sm font-semibold">
            问题 {i + 1}：{row.q}
          </p>
          <p className="mt-1 text-sm leading-6">→ {row.a}</p>
          <p className="mt-1 text-sm font-bold">选用：{row.r}</p>
        </li>
      ))}
      <li className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm leading-6 text-[#475569]">
        都不满足？例如数据明显有两个峰、或有强烈偏斜，就不要硬套这三种模型：先画直方图观察，再考虑其他分布。
      </li>
    </ol>
  );
}

/* ------------------------------------------------------------------ */

function renderFigure(id: Phase07FigureId) {
  switch (id) {
    case "weight-histogram":
      return <WeightHistogram />;
    case "bell-build":
      return <BellBuild />;
    case "mu-sigma-compare":
      return <MuSigmaCompare />;
    case "z-ruler":
      return <ZRuler />;
    case "standardize-steps":
      return <StandardizeSteps />;
    case "interval-two-axes":
      return <IntervalTwoAxes />;
    case "pass-vs-sigma":
      return <PassVsSigma />;
    case "top-five-percent":
      return <TopPercent />;
    case "cdf-quantile":
      return <CdfQuantile />;
    case "quartiles":
      return <Quartiles />;
    case "three-shapes":
      return <ThreeShapes />;
    case "mean-median":
      return <MeanMedian />;
    case "decision-flow":
      return <DecisionFlow />;
    default:
      return null;
  }
}

interface Phase07FigureProps {
  figure: Phase07FigureData;
  index: number;
}

export function Phase07Figure({ figure, index }: Phase07FigureProps) {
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
export function Phase07InlineFigure({ id }: { id: Phase07FigureId }) {
  return <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">{renderFigure(id)}</div>;
}