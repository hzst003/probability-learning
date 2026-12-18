"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RichText } from "../../phase02/components/RichText";
import type { Phase14Figure as Phase14FigureData } from "../types";
import { compareEstimationQuality, repeatedSampleMeans, varianceBiasDemo } from "../utils/estimation";
import { createRng, randomInt, sampleIndices } from "../utils/random";
import { DEFAULT_SHIFT_SIZES, generateLengths, pick, proportionalAllocation, SHIFTS } from "../utils/sampling";
import { deviationTable, fmt, histogram, mean, normalPdf, sampleStd, standardError } from "../utils/statistics";

interface Phase14FigureProps {
  figure: Phase14FigureData;
  index: number;
}

const AXIS_TICK = { fontSize: 10, fill: "#64748B" };

function PopulationVsSample() {
  const { selected, popMean, sampleMean } = useMemo(() => {
    const values = generateLengths(200, 100, 2, 71101);
    const idx = sampleIndices(200, 20, createRng(71102));
    return { selected: new Set(idx), popMean: mean(values), sampleMean: mean(pick(values, idx)) };
  }, []);
  const cols = 20;
  const cell = 16;
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${cols * cell + 20} ${10 * cell + 20}`} className="h-auto w-full" role="img" aria-label="200 件产品中随机抽取 20 件">
        <rect x={2} y={2} width={cols * cell + 16} height={10 * cell + 16} rx={10} fill="#F8FAFC" stroke="#CBD5E1" />
        {Array.from({ length: 200 }, (_, i) => (
          <circle
            key={i}
            cx={10 + (i % cols) * cell + cell / 2}
            cy={10 + Math.floor(i / cols) * cell + cell / 2}
            r={5.5}
            fill={selected.has(i) ? "#2563EB" : "#CBD5E1"}
          />
        ))}
      </svg>
      <p className="text-xs text-[#475569]">
        示意总体 N = 200（灰 + 蓝），样本 n = 20（蓝）。本图由随机数实时算出：总体均值 μ = {fmt(popMean, 3)} mm，样本均值 x̄ = {fmt(sampleMean, 3)} mm。
      </p>
    </div>
  );
}

function SampleSizeError() {
  const data = useMemo(() => {
    const N = 10000;
    const values = generateLengths(N, 100, 2, 71201);
    const rng = createRng(71202);
    return [10, 30, 50, 100, 300, 500].map((n) => {
      const means: number[] = [];
      for (let r = 0; r < 200; r += 1) means.push(mean(pick(values, sampleIndices(N, n, rng))));
      return { n: String(n), sim: sampleStd(means), theory: standardError(2, n) };
    });
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" tick={AXIS_TICK} label={{ value: "样本量 n", position: "insideBottomRight", offset: -4, fontSize: 11 }} />
          <YAxis tick={AXIS_TICK} />
          <Tooltip formatter={(v) => `${fmt(Number(v), 4)} mm`} />
          <Legend />
          <Line dataKey="sim" name="模拟：样本均值的标准差" stroke="#2563EB" strokeWidth={2} isAnimationActive={false} />
          <Line dataKey="theory" name="理论：σ/√n" stroke="#F97316" strokeDasharray="5 4" strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function SrsGrid() {
  const selected = useMemo(() => new Set(sampleIndices(100, 10, createRng(72101))), []);
  const cell = 34;
  return (
    <svg viewBox={`0 0 ${10 * cell} ${10 * cell}`} className="mx-auto h-auto w-full max-w-[420px]" role="img" aria-label="100 件产品随机选中 10 件">
      {Array.from({ length: 100 }, (_, i) => {
        const on = selected.has(i);
        return (
          <g key={i}>
            <rect x={(i % 10) * cell + 2} y={Math.floor(i / 10) * cell + 2} width={cell - 4} height={cell - 4} rx={6} fill={on ? "#2563EB" : "#F1F5F9"} stroke={on ? "#1D4ED8" : "#E2E8F0"} />
            <text x={(i % 10) * cell + cell / 2} y={Math.floor(i / 10) * cell + cell / 2 + 4} textAnchor="middle" fontSize={10} fill={on ? "#FFFFFF" : "#94A3B8"}>
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SystematicInterval() {
  const k = 10;
  const start = useMemo(() => randomInt(1, k, createRng(72201)), []);
  const shown = 60;
  const step = 11;
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${shown * step + 20} 90`} className="h-auto w-full min-w-[560px]" role="img" aria-label="系统抽样间隔示意">
        <line x1={10} y1={45} x2={shown * step + 10} y2={45} stroke="#CBD5E1" />
        {Array.from({ length: shown }, (_, i) => {
          const id = i + 1;
          const on = id >= start && (id - start) % k === 0;
          return (
            <g key={id}>
              <rect x={10 + i * step} y={on ? 30 : 38} width={step - 2} height={on ? 30 : 14} rx={2} fill={on ? "#2563EB" : "#E2E8F0"} />
              {on ? (
                <text x={10 + i * step + (step - 2) / 2} y={22} textAnchor="middle" fontSize={10} fill="#1D4ED8">
                  {id}
                </text>
              ) : null}
            </g>
          );
        })}
        {Array.from({ length: 5 }, (_, j) => {
          const x1 = 10 + (start - 1 + j * k) * step + (step - 2) / 2;
          const x2 = x1 + k * step;
          return (
            <g key={j}>
              <line x1={x1} y1={72} x2={x2} y2={72} stroke="#F97316" markerEnd="url(#arrow14)" />
              <text x={(x1 + x2) / 2} y={86} textAnchor="middle" fontSize={10} fill="#F97316">
                间隔 k = {k}
              </text>
            </g>
          );
        })}
        <defs>
          <marker id="arrow14" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 z" fill="#F97316" />
          </marker>
        </defs>
      </svg>
      <p className="mt-1 text-xs text-[#475569]">
        总体 1000 件、抽 100 件：k = 1000 ÷ 100 = 10。本图随机起点为第 {start} 件，于是抽取第 {start}、{start + k}、{start + 2 * k}… 件（图中只画前 60 件）。
      </p>
    </div>
  );
}

function StratifiedAllocation() {
  const data = useMemo(() => {
    const sizes = SHIFTS.map((s) => DEFAULT_SHIFT_SIZES[s.id]);
    const alloc = proportionalAllocation(sizes, 100);
    const N = sizes.reduce((a, b) => a + b, 0);
    return SHIFTS.map((s, k) => ({ name: s.label, size: sizes[k], share: sizes[k] / N, sample: alloc[k], color: s.color }));
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 12, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={AXIS_TICK} />
          <Tooltip formatter={(v, name) => (name === "抽样数量" ? `${v} 件` : String(v))} />
          <Bar dataKey="sample" name="抽样数量" fill="#2563EB" isAnimationActive={false}>
            <LabelList dataKey="sample" position="top" fontSize={12} fill="#1D4ED8" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ClusterBatches() {
  const chosen = useMemo(() => new Set(sampleIndices(100, 5, createRng(72401))), []);
  const cell = 34;
  const shiftOf = (b: number) => (b < 40 ? SHIFTS[0] : b < 75 ? SHIFTS[1] : SHIFTS[2]);
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${10 * cell} ${10 * cell}`} className="mx-auto h-auto w-full max-w-[420px]" role="img" aria-label="100 个批次中随机选 5 个批次">
        {Array.from({ length: 100 }, (_, b) => {
          const on = chosen.has(b);
          const s = shiftOf(b);
          return (
            <g key={b}>
              <rect x={(b % 10) * cell + 2} y={Math.floor(b / 10) * cell + 2} width={cell - 4} height={cell - 4} rx={4} fill={on ? s.color : s.light} stroke={on ? "#0F172A" : "none"} strokeWidth={on ? 2 : 0} />
              <text x={(b % 10) * cell + cell / 2} y={Math.floor(b / 10) * cell + cell / 2 + 4} textAnchor="middle" fontSize={9} fill={on ? "#FFFFFF" : "#64748B"}>
                {b + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-[#475569]">
        10000 件按每 100 件分成 100 个批次（上午 1–40、下午 41–75、晚上 76–100）。随机选中批次：
        {[...chosen].map((b) => `#${b + 1}`).join("、")}，被选批次的 500 件全部检测。
      </p>
    </div>
  );
}

function DeviationSquares() {
  const values = [98, 99, 100, 101, 102, 99, 100, 101, 100, 100];
  const rows = deviationTable(values);
  const m = mean(values);
  const scale = 34;
  const top = 103;
  const W = values.length * 60 + 40;
  const H = 6 * scale;
  const y = (v: number) => (top - v) * scale;
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[520px]" role="img" aria-label="每个数据与均值的偏差平方">
        {[98, 99, 100, 101, 102].map((v) => (
          <g key={v}>
            <line x1={30} x2={W} y1={y(v)} y2={y(v)} stroke="#F1F5F9" />
            <text x={4} y={y(v) + 4} fontSize={10} fill="#94A3B8">
              {v}
            </text>
          </g>
        ))}
        <line x1={30} x2={W} y1={y(m)} y2={y(m)} stroke="#F97316" strokeDasharray="5 4" />
        <text x={W - 4} y={y(m) - 4} fontSize={10} textAnchor="end" fill="#F97316">
          x̄ = {fmt(m, 1)}
        </text>
        {rows.map((r, i) => {
          const cx = 50 + i * 60;
          const side = Math.abs(r.deviation) * scale;
          const yTop = Math.min(y(r.value), y(m));
          return (
            <g key={r.index}>
              {side > 0 ? <rect x={cx} y={yTop} width={side} height={side} fill="#2563EB" fillOpacity={0.18} stroke="#2563EB" /> : null}
              <line x1={cx} x2={cx} y1={y(r.value)} y2={y(m)} stroke="#2563EB" />
              <circle cx={cx} cy={y(r.value)} r={5} fill="#2563EB" />
              <text x={cx} y={H - 6} fontSize={10} textAnchor="middle" fill="#475569">
                {fmt(r.squared, 0)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-xs text-[#475569]">
        竖线长度 = 偏差 |xᵢ − x̄|，方块面积 = 偏差平方；底部数字为 (xᵢ − x̄)²，合计 {fmt(rows.reduce((s, r) => s + r.squared, 0), 0)}。
      </p>
    </div>
  );
}

function NMinus1Bias() {
  const data = useMemo(() => {
    const r = varianceBiasDemo(100, 2, 5, 4000, 73201);
    return [
      { name: "真实方差 σ²", value: r.trueVariance },
      { name: "除以 n 的平均", value: r.avgDivideByN },
      { name: "除以 n−1 的平均", value: r.avgDivideByNMinus1 },
    ];
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 12, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={AXIS_TICK} domain={[0, 5]} />
          <Tooltip formatter={(v) => fmt(Number(v), 3)} />
          <ReferenceLine y={4} stroke="#16A34A" strokeDasharray="4 4" />
          <Bar dataKey="value" fill="#2563EB" isAnimationActive={false}>
            <LabelList dataKey="value" position="top" formatter={(v) => fmt(Number(v), 3)} fontSize={12} fill="#1D4ED8" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function PopulationVsSamplingDist() {
  const data = useMemo(() => {
    const means = repeatedSampleMeans(100, 2, 10, 2000, createRng(74101));
    const se = standardError(2, 10);
    return histogram(means, 93, 107, 70).map((b) => ({
      x: Number(fmt(b.center, 1)),
      simulated: b.density,
      population: normalPdf(b.center, 100, 2),
      sampling: normalPdf(b.center, 100, se),
    }));
  }, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="x" tick={AXIS_TICK} interval={9} />
          <YAxis tick={AXIS_TICK} />
          <Tooltip formatter={(v) => fmt(Number(v), 3)} />
          <Legend />
          <Bar dataKey="simulated" name="2000 个样本均值（模拟）" fill="#BFDBFE" isAnimationActive={false} />
          <Line dataKey="population" name="单件产品长度 N(100, 2²)" stroke="#64748B" dot={false} strokeWidth={2} isAnimationActive={false} />
          <Line dataKey="sampling" name="样本均值 N(100, 0.632²)" stroke="#F97316" dot={false} strokeWidth={2} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function SeVsN() {
  const data = [1, 4, 10, 16, 25, 30, 50, 64, 100].map((n) => ({ n: String(n), se: standardError(2, n) }));
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 16, right: 12, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" tick={AXIS_TICK} label={{ value: "n", position: "insideBottomRight", offset: -4, fontSize: 11 }} />
          <YAxis tick={AXIS_TICK} />
          <Tooltip formatter={(v) => `${fmt(Number(v), 3)} mm`} />
          <Line dataKey="se" name="SE = 2/√n" stroke="#2563EB" strokeWidth={2} isAnimationActive={false}>
            <LabelList dataKey="se" position="top" formatter={(v) => fmt(Number(v), 2)} fontSize={10} fill="#1D4ED8" />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function RepeatedEstimates() {
  const data = useMemo(() => {
    const rng = createRng(75101);
    const small = repeatedSampleMeans(100, 2, 10, 30, rng);
    const large = repeatedSampleMeans(100, 2, 100, 30, rng);
    return small.map((v, i) => ({ trial: i + 1, n10: v, n100: large[i] }));
  }, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="trial" tick={AXIS_TICK} />
          <YAxis domain={[98, 102]} tick={AXIS_TICK} />
          <Tooltip formatter={(v) => `${fmt(Number(v), 3)} mm`} labelFormatter={(l) => `第 ${l} 次`} />
          <Legend />
          <ReferenceLine y={100} stroke="#16A34A" strokeDasharray="4 4" />
          <Line dataKey="n10" name="n = 10 的估计" stroke="#F97316" strokeWidth={1.5} dot={{ r: 2 }} isAnimationActive={false} />
          <Line dataKey="n100" name="n = 100 的估计" stroke="#2563EB" strokeWidth={1.5} dot={{ r: 2 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function EstimateErrorVsN() {
  const data = useMemo(
    () =>
      compareEstimationQuality(100, 2, [10, 30, 100, 500], 500, 0.5, 75201).map((row) => ({
        n: `n=${row.n}`,
        sim: row.meanAbsError,
        theory: row.theorySE * Math.sqrt(2 / Math.PI),
      })),
    [],
  );
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={AXIS_TICK} />
          <Tooltip formatter={(v) => `${fmt(Number(v), 4)} mm`} />
          <Legend />
          <Bar dataKey="sim" name="模拟平均 |误差|" fill="#2563EB" isAnimationActive={false} />
          <Bar dataKey="theory" name="理论 ≈ 0.80·σ/√n" fill="#BFDBFE" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function renderFigure(id: Phase14FigureData["id"]) {
  switch (id) {
    case "population-vs-sample":
      return <PopulationVsSample />;
    case "sample-size-error":
      return <SampleSizeError />;
    case "srs-grid":
      return <SrsGrid />;
    case "systematic-interval":
      return <SystematicInterval />;
    case "stratified-allocation":
      return <StratifiedAllocation />;
    case "cluster-batches":
      return <ClusterBatches />;
    case "deviation-squares":
      return <DeviationSquares />;
    case "n-minus-1-bias":
      return <NMinus1Bias />;
    case "population-vs-sampling-dist":
      return <PopulationVsSamplingDist />;
    case "se-vs-n":
      return <SeVsN />;
    case "repeated-estimates":
      return <RepeatedEstimates />;
    case "estimate-error-vs-n":
      return <EstimateErrorVsN />;
    default:
      return null;
  }
}

export function Phase14Figure({ figure, index }: Phase14FigureProps) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
      <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <p className="text-sm font-semibold text-[#0F172A]">
          图 {index}：{figure.title}
        </p>
      </div>
      <div className="p-4">{renderFigure(figure.id)}</div>
      <figcaption className="border-t border-[#E2E8F0] px-4 py-3 text-sm leading-7 text-[#475569]">
        <RichText text={figure.caption} />
      </figcaption>
    </figure>
  );
}
