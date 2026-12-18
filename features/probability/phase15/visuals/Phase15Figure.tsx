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
import { repeatedSampleMeans } from "../../phase14/utils/estimation";
import { createRng } from "../../phase14/utils/random";
import { fmt, histogram, mean, normalPdf, sampleStd } from "../../phase14/utils/statistics";
import { DistributionCurve } from "../components/DistributionCurve";
import { IntervalStack } from "../components/IntervalGraphics";
import type { Phase15Figure as Phase15FigureData } from "../types";
import { computeInterval, simulateCoverage, summarizeCoverage } from "../utils/confidence-interval";
import { normalQuantile, normalUpperTail, standardPdf, tQuantile, twoSidedCritical } from "../utils/distributions";
import { compareEstimators } from "../utils/estimation";
import { runTest, theoreticalRejectionProb } from "../utils/hypothesis-testing";

interface Phase15FigureProps {
  figure: Phase15FigureData;
  index: number;
}

const AXIS_TICK = { fontSize: 10, fill: "#64748B" };

function EstimateHistogram() {
  const { bins, avg, sd } = useMemo(() => {
    const means = repeatedSampleMeans(100, 2, 100, 1000, createRng(76101));
    const b = histogram(means, 99.2, 100.8, 32).map((bin) => ({
      label: fmt(bin.center, 2),
      density: bin.density,
      theory: normalPdf(bin.center, 100, 0.2),
    }));
    return { bins: b, avg: mean(means), sd: sampleStd(means) };
  }, []);
  return (
    <div className="space-y-2">
      <div className="h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={bins} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="label" tick={AXIS_TICK} interval={3} />
            <YAxis tick={AXIS_TICK} />
            <Tooltip formatter={(v) => fmt(Number(v), 3)} />
            <Legend />
            <Bar dataKey="density" name="1000 个 x̄ 的频率密度" fill="#93C5FD" isAnimationActive={false} />
            <Line dataKey="theory" name="理论 N(100, 0.2²)" stroke="#F97316" strokeWidth={2} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-[#475569]">
        模拟：1000 个 x̄ 的平均 = {fmt(avg, 4)}，标准差 = {fmt(sd, 4)}；理论：E(X̄) = 100，SE = 2/√100 = 0.2。
      </p>
    </div>
  );
}

function EstimatorComparison() {
  const rows = useMemo(() => compareEstimators(100, 2, 25, 2000, 76201), []);
  const data = rows.map((r) => ({ name: r.label, sd: r.sdOfEstimates, avg: r.meanOfEstimates }));
  return (
    <div className="space-y-2">
      <div className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 12, left: -8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#334155" }} />
            <YAxis tick={AXIS_TICK} label={{ value: "估计值的标准差", angle: -90, position: "insideLeft", offset: 18, fontSize: 11, fill: "#64748B" }} />
            <Tooltip formatter={(v) => fmt(Number(v), 4)} />
            <Bar dataKey="sd" name="估计值的标准差（越小越有效）" fill="#2563EB" isAnimationActive={false}>
              <LabelList dataKey="sd" position="top" formatter={(v) => fmt(Number(v), 3)} fontSize={11} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-xs tabular-nums">
          <thead className="bg-[#F8FAFC] text-[#64748B]">
            <tr>
              <th className="px-3 py-1.5">估计量</th>
              <th className="px-3 py-1.5">2000 次估计的平均（真实 μ = 100）</th>
              <th className="px-3 py-1.5">估计值标准差</th>
              <th className="px-3 py-1.5">理论标准差</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-[#F1F5F9]">
                <td className="px-3 py-1.5 font-semibold text-[#2563EB]">{r.label}</td>
                <td className="px-3 py-1.5">{fmt(r.meanOfEstimates, 4)}</td>
                <td className="px-3 py-1.5">{fmt(r.sdOfEstimates, 4)}</td>
                <td className="px-3 py-1.5">
                  {r.key === "mean" ? "σ/√n = 0.400" : r.key === "first" ? "σ = 2.000" : "≈ 1.2533·σ/√n ≈ 0.50（大样本近似）"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ZvsTCritical() {
  const z = twoSidedCritical(0.95, null);
  const t4 = tQuantile(0.975, 4);
  return (
    <div className="space-y-2">
      <DistributionCurve df={null} compareDf={4} critical={{ lower: -t4, upper: t4 }} centralCritical={z} ariaLabel="标准正态与 t(4) 分布的比较" />
      <p className="text-xs text-[#475569]">
        蓝色实线：标准正态；橙色虚线：t(4)。蓝色区域为标准正态中间 95%（±{fmt(z, 3)}）；红色虚线为 t(4) 的 95% 临界值 ±{fmt(t4, 3)}，红色区域为其外侧。
      </p>
    </div>
  );
}

function WidthVsN() {
  const data = useMemo(() => {
    const ns = [2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 75, 100, 150, 200];
    return ns.map((n) => {
      const w = (c: number, known: boolean) => {
        const r = computeInterval({ xbar: 0, sd: 2, n, confidence: c, sigmaKnown: known });
        return r.ok ? r.width : null;
      };
      return { n, z90: w(0.9, true), z95: w(0.95, true), z99: w(0.99, true), t95: w(0.95, false) };
    });
  }, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" type="number" scale="log" domain={[2, 200]} ticks={[2, 5, 10, 20, 50, 100, 200]} tick={AXIS_TICK} />
          <YAxis domain={[0, 8]} allowDataOverflow tick={AXIS_TICK} />
          <Tooltip formatter={(v) => `${fmt(Number(v), 3)} mm`} labelFormatter={(l) => `n = ${l}`} />
          <Legend />
          <Line dataKey="z90" name="90% z" stroke="#93C5FD" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="z95" name="95% z" stroke="#2563EB" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="z99" name="99% z" stroke="#1E3A8A" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="t95" name="95% t" stroke="#F97316" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function Coverage50() {
  const { rows, summary } = useMemo(() => {
    const r = simulateCoverage(100, 2, 30, 0.95, "z", 50, createRng(78101));
    return { rows: r, summary: summarizeCoverage(r) };
  }, []);
  const half = Math.max(...rows.map((r) => Math.max(Math.abs(r.lower - 100), Math.abs(r.upper - 100)))) * 1.05;
  return (
    <div className="space-y-2">
      <IntervalStack intervals={rows} mu={100} domain={[100 - half, 100 + half]} ariaLabel="50 个 95% 置信区间" />
      <p className="text-xs text-[#475569]">
        本图 50 个区间中覆盖 {summary.covered} 个、未覆盖 {summary.missed} 个（覆盖比例 {fmt(summary.rate * 100, 0)}%）；理论上平均未覆盖 2.5 个。
      </p>
    </div>
  );
}

function CoverageByLevel() {
  const data = useMemo(() => {
    const rng = createRng(78201);
    return [0.9, 0.95, 0.99].map((c) => {
      const s = summarizeCoverage(simulateCoverage(100, 2, 30, c, "z", 2000, rng));
      return { name: `${Math.round(c * 100)}%`, theory: c * 100, sim: s.rate * 100 };
    });
  }, []);
  return (
    <div className="h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 12, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#334155" }} />
          <YAxis domain={[80, 100]} allowDataOverflow tick={AXIS_TICK} tickFormatter={(v: number) => `${v}%`} />
          <Tooltip formatter={(v) => `${fmt(Number(v), 2)}%`} />
          <Legend />
          <Bar dataKey="theory" name="理论覆盖率" fill="#BFDBFE" isAnimationActive={false}>
            <LabelList dataKey="theory" position="top" formatter={(v) => `${fmt(Number(v), 0)}%`} fontSize={11} />
          </Bar>
          <Bar dataKey="sim" name="模拟覆盖比例" fill="#2563EB" isAnimationActive={false}>
            <LabelList dataKey="sim" position="top" formatter={(v) => `${fmt(Number(v), 1)}%`} fontSize={11} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function RejectionRegion() {
  const res = runTest({ mu0: 100, xbar: 100.5, sd: 2, n: 100, alpha: 0.05, direction: "right", sigmaKnown: true });
  if (!res.ok) return null;
  return (
    <div className="space-y-2">
      <DistributionCurve df={null} stat={res.stat} critical={res.critical} ariaLabel="右侧 z 检验拒绝域" statLabel={`z = ${fmt(res.stat, 2)}`} />
      <p className="text-xs text-[#475569]">
        临界值 z₀.₀₅ = {fmt(res.critical.upper ?? Number.NaN, 4)}；z = {fmt(res.stat, 2)} ≥ 临界值，落入拒绝域；P 值 = {fmt(res.p, 5)}。
      </p>
    </div>
  );
}

function PowerCurve() {
  const data = useMemo(() => {
    const out: { mu: number; n30: number; n100: number }[] = [];
    for (let k = 0; k <= 60; k += 1) {
      const mu = 99.5 + k * 0.025;
      out.push({
        mu: Math.round(mu * 1000) / 1000,
        n30: theoreticalRejectionProb(mu, 100, 2, 30, 0.05, "right", "z"),
        n100: theoreticalRejectionProb(mu, 100, 2, 100, 0.05, "right", "z"),
      });
    }
    return out;
  }, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="mu" type="number" domain={[99.5, 101]} tick={AXIS_TICK} label={{ value: "新工艺真实均值 (mm)", position: "insideBottomRight", offset: -4, fontSize: 11 }} />
          <YAxis domain={[0, 1]} tick={AXIS_TICK} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
          <Tooltip formatter={(v) => `${fmt(Number(v) * 100, 2)}%`} labelFormatter={(l) => `真实均值 = ${l}`} />
          <Legend />
          <ReferenceLine x={100} stroke="#16A34A" strokeDasharray="4 4" label={{ value: "μ₀", fill: "#16A34A", fontSize: 11, position: "top" }} />
          <ReferenceLine y={0.05} stroke="#DC2626" strokeDasharray="4 4" label={{ value: "α = 0.05", fill: "#DC2626", fontSize: 11, position: "insideTopLeft" }} />
          <Line dataKey="n30" name="n = 30" stroke="#F97316" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="n100" name="n = 100" stroke="#2563EB" strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function PValueTail() {
  const z = 2;
  const p = normalUpperTail(z);
  const integral = useMemo(() => {
    const steps = 4000;
    const hi = 12;
    const h = (hi - z) / steps;
    let s = 0;
    for (let i = 0; i <= steps; i += 1) s += (i === 0 || i === steps ? 1 : i % 2 ? 4 : 2) * standardPdf(z + i * h);
    return (s * h) / 3;
  }, []);
  return (
    <div className="space-y-2">
      <DistributionCurve df={null} stat={z} pDirection="right" critical={{ lower: null, upper: normalQuantile(0.95) }} ariaLabel="右侧 P 值尾部面积" statLabel="z = 2" />
      <p className="text-xs text-[#475569]">
        P = P(Z ≥ 2) = 1 − Φ(2) = {fmt(p, 6)}；对密度曲线从 2 到 12 做 Simpson 数值积分得 {fmt(integral, 6)}，两者一致。
      </p>
    </div>
  );
}

function PVsN() {
  const data = useMemo(() => {
    const ns = [10, 25, 50, 100, 200, 400, 800, 1600];
    return ns.map((n) => {
      const r = runTest({ mu0: 100, xbar: 100.3, sd: 2, n, alpha: 0.05, direction: "right", sigmaKnown: true });
      const p = r.ok ? r.p : Number.NaN;
      return { n, logp: -Math.log10(p), p };
    });
  }, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" type="number" scale="log" domain={[10, 1600]} ticks={[10, 25, 50, 100, 200, 400, 800, 1600]} tick={AXIS_TICK} />
          <YAxis tick={AXIS_TICK} label={{ value: "−log₁₀ P", angle: -90, position: "insideLeft", offset: 18, fontSize: 11, fill: "#64748B" }} />
          <Tooltip formatter={(_, __, item) => `P = ${Number((item as { payload: { p: number } }).payload.p).toExponential(3)}`} labelFormatter={(l) => `n = ${l}`} />
          <ReferenceLine y={-Math.log10(0.05)} stroke="#F97316" strokeDasharray="4 4" label={{ value: "α = 0.05", fill: "#F97316", fontSize: 11, position: "insideTopLeft" }} />
          <ReferenceLine y={2} stroke="#DC2626" strokeDasharray="4 4" label={{ value: "α = 0.01", fill: "#DC2626", fontSize: 11, position: "insideTopLeft" }} />
          <Line dataKey="logp" name="−log₁₀ P" stroke="#2563EB" strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function FigureBody({ id }: { id: Phase15FigureData["id"] }) {
  switch (id) {
    case "estimate-histogram":
      return <EstimateHistogram />;
    case "estimator-comparison":
      return <EstimatorComparison />;
    case "z-vs-t-critical":
      return <ZvsTCritical />;
    case "width-vs-n":
      return <WidthVsN />;
    case "coverage-50":
      return <Coverage50 />;
    case "coverage-by-level":
      return <CoverageByLevel />;
    case "rejection-region":
      return <RejectionRegion />;
    case "power-curve":
      return <PowerCurve />;
    case "p-value-tail":
      return <PValueTail />;
    case "p-vs-n":
      return <PVsN />;
    default:
      return null;
  }
}

export function Phase15Figure({ figure, index }: Phase15FigureProps) {
  return (
    <figure className="rounded-xl border border-[#E2E8F0] bg-white p-4">
      <p className="mb-3 text-sm font-semibold text-[#0F172A]">
        图 {index}：{figure.title}
      </p>
      <FigureBody id={figure.id} />
      <figcaption className="mt-2 text-xs leading-6 text-[#64748B]">
        <RichText text={figure.caption} />
      </figcaption>
    </figure>
  );
}
