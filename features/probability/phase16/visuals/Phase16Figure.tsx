"use client";

import { useCallback, useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ComposedChart, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RichText } from "../../phase02/components/RichText";
import { createRng, normal } from "../../phase14/utils/random";
import { fmt, normalPdf } from "../../phase14/utils/statistics";
import { DistributionCurve } from "../../phase15/components/DistributionCurve";
import { DensityTailCurve } from "../components/DensityTailCurve";
import { KindBadge } from "../components/LabParts";
import type { Phase16Figure as Phase16FigureData } from "../types";
import { familywiseError, oneWayAnova } from "../utils/anova";
import { chiSquareIndependence, monteCarloChiSquare } from "../utils/chi-square";
import { pearson } from "../utils/correlation";
import { meanOf, varianceOf } from "../utils/data-input";
import { oneSampleTest } from "../utils/one-sample-test";
import { chiSquarePdf, fmtP, fPdf, tUpperTail } from "../utils/statistical-distributions";
import { welchTest } from "../utils/two-sample-test";

interface Phase16FigureProps {
  figure: Phase16FigureData;
  index: number;
}

const AXIS_TICK = { fontSize: 10, fill: "#64748B" };

/* ------------------------------ 第 81 课 ------------------------------ */

function OneSampleCurve() {
  const res = oneSampleTest({ mu0: 100, xbar: 100.4, s: 2, sigma: 2, sigmaKnown: true, n: 100, alpha: 0.05, direction: "two" });
  if (!res.ok) return null;
  return (
    <div className="space-y-2">
      <DistributionCurve df={null} stat={res.stat} critical={res.critical} pDirection="two" statLabel={`z = ${fmt(res.stat, 2)}`} ariaLabel="教材案例的双侧 z 检验" />
      <p className="text-xs text-[#475569]">
        z = {fmt(res.stat, 4)}；双侧 P = 2 × P(Z ≥ 2) = {fmt(res.p, 5)}；临界值 ±{fmt(res.critical.upper ?? Number.NaN, 4)}。z 落入右侧拒绝域。
      </p>
    </div>
  );
}

function OneSamplePvsN() {
  const data = useMemo(() => {
    const ns = [10, 16, 25, 36, 50, 64, 81, 100, 144, 196, 256, 400];
    return ns.map((n) => {
      const z = oneSampleTest({ mu0: 100, xbar: 100.4, s: 2, sigma: 2, sigmaKnown: true, n, alpha: 0.05, direction: "two" });
      const t = oneSampleTest({ mu0: 100, xbar: 100.4, s: 2, sigma: 2, sigmaKnown: false, n, alpha: 0.05, direction: "two" });
      return { n, z: z.ok ? z.p : null, t: t.ok ? t.p : null };
    });
  }, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" type="number" scale="log" domain={[10, 400]} ticks={[10, 25, 50, 100, 200, 400]} tick={AXIS_TICK} />
          <YAxis domain={[0, 0.6]} tick={AXIS_TICK} />
          <Tooltip formatter={(v) => fmt(Number(v), 5)} labelFormatter={(l) => `n = ${l}`} />
          <Legend />
          <ReferenceLine y={0.05} stroke="#DC2626" strokeDasharray="4 4" label={{ value: "α = 0.05", fill: "#DC2626", fontSize: 11, position: "insideTopRight" }} />
          <Line dataKey="z" name="z 检验 P 值（σ = 2 已知）" stroke="#2563EB" strokeWidth={2} isAnimationActive={false} />
          <Line dataKey="t" name="t 检验 P 值（s = 2）" stroke="#F97316" strokeWidth={2} strokeDasharray="5 4" isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------ 第 82 课 ------------------------------ */

function WelchVsPooled() {
  const data = useMemo(() => {
    const scenarios = [
      { name: "n 相等、σ 相等", n1: 20, s1: 2, n2: 20, s2: 2 },
      { name: "n 相等、σ 不等", n1: 20, s1: 1, n2: 20, s2: 3 },
      { name: "小样本组 σ 大", n1: 10, s1: 3, n2: 40, s2: 1 },
      { name: "大样本组 σ 大", n1: 40, s1: 3, n2: 10, s2: 1 },
    ];
    const rng = createRng(82001);
    const reps = 2000;
    return scenarios.map((sc) => {
      let welch = 0;
      let pooled = 0;
      for (let r = 0; r < reps; r += 1) {
        const a = Array.from({ length: sc.n1 }, () => normal(100, sc.s1, rng));
        const b = Array.from({ length: sc.n2 }, () => normal(100, sc.s2, rng));
        const res = welchTest({
          a: { n: sc.n1, mean: meanOf(a), sd: Math.sqrt(varianceOf(a)) },
          b: { n: sc.n2, mean: meanOf(b), sd: Math.sqrt(varianceOf(b)) },
          alpha: 0.05,
          direction: "two",
        });
        if (res.ok) {
          if (res.reject) welch += 1;
          if (res.pooled && res.pooled.p <= 0.05) pooled += 1;
        }
      }
      return { name: sc.name, welch: (welch / reps) * 100, pooled: (pooled / reps) * 100 };
    });
  }, []);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
        <KindBadge kind="simulation" /> 两条线真实均值相同（H₀ 为真），每种情形重复 2000 次，统计“错误地拒绝 H₀”的比例。理想值 = α = 5%。
      </div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 12, left: -8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#334155" }} />
            <YAxis tick={AXIS_TICK} tickFormatter={(v: number) => `${v}%`} />
            <Tooltip formatter={(v) => `${fmt(Number(v), 1)}%`} />
            <Legend />
            <ReferenceLine y={5} stroke="#16A34A" strokeDasharray="4 4" label={{ value: "α = 5%", fill: "#16A34A", fontSize: 11, position: "insideTopLeft" }} />
            <Bar dataKey="welch" name="Welch t 检验" fill="#2563EB" isAnimationActive={false}>
              <LabelList dataKey="welch" position="top" formatter={(v) => `${fmt(Number(v), 1)}%`} fontSize={10} />
            </Bar>
            <Bar dataKey="pooled" name="合并方差 t 检验" fill="#F97316" isAnimationActive={false}>
              <LabelList dataKey="pooled" position="top" formatter={(v) => `${fmt(Number(v), 1)}%`} fontSize={10} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TwoPopulationOverlap() {
  const { path1, path2, overlap } = useMemo(() => {
    const lo = 94;
    const hi = 107;
    const N = 260;
    const W = 640;
    const H = 220;
    const yMax = normalPdf(100.2, 100.2, 1.5) * 1.12;
    const sx = (x: number) => 16 + ((x - lo) / (hi - lo)) * (W - 32);
    const sy = (y: number) => H - 30 - (y / yMax) * (H - 50);
    const mk = (mu: number, sd: number) =>
      Array.from({ length: N + 1 }, (_, i) => {
        const x = lo + ((hi - lo) * i) / N;
        return `${i === 0 ? "M" : "L"}${sx(x).toFixed(1)},${sy(normalPdf(x, mu, sd)).toFixed(1)}`;
      }).join(" ");
    let ov = 0;
    const h = (hi - lo) / 4000;
    for (let i = 0; i < 4000; i += 1) {
      const x = lo + (i + 0.5) * h;
      ov += Math.min(normalPdf(x, 100.2, 1.5), normalPdf(x, 100.8, 2)) * h;
    }
    return { path1: mk(100.2, 1.5), path2: mk(100.8, 2), overlap: ov };
  }, []);
  const lo = 94;
  const hi = 107;
  const sx = (x: number) => 16 + ((x - lo) / (hi - lo)) * (640 - 32);
  return (
    <div className="space-y-2">
      <svg viewBox="0 0 640 220" className="h-auto w-full" role="img" aria-label="两条生产线产品长度分布的重叠">
        <path d={path1} fill="none" stroke="#2563EB" strokeWidth={2.2} />
        <path d={path2} fill="none" stroke="#F97316" strokeWidth={2.2} />
        <line x1={sx(100.2)} x2={sx(100.2)} y1={20} y2={190} stroke="#2563EB" strokeDasharray="4 3" />
        <line x1={sx(100.8)} x2={sx(100.8)} y1={20} y2={190} stroke="#F97316" strokeDasharray="4 3" />
        <line x1={16} x2={624} y1={190} y2={190} stroke="#94A3B8" />
        {[94, 96, 98, 100, 102, 104, 106].map((t) => (
          <text key={t} x={sx(t)} y={206} textAnchor="middle" fontSize={11} fill="#64748B">
            {t}
          </text>
        ))}
        <text x={sx(100.2) - 6} y={16} textAnchor="end" fontSize={11} fill="#2563EB">
          A：N(100.2, 1.5²)
        </text>
        <text x={sx(100.8) + 6} y={16} fontSize={11} fill="#F97316">
          B：N(100.8, 2.0²)
        </text>
      </svg>
      <p className="text-xs text-[#475569]">
        两个分布的重叠面积（数值积分）= {fmt(overlap * 100, 1)}%。均值差 0.6 mm 在 n = 100 时统计显著，但单件产品的长度高度重叠。
      </p>
    </div>
  );
}

/* ------------------------------ 第 83 课 ------------------------------ */

function AnovaFCurve() {
  const res = oneWayAnova([
    { name: "A", values: [100, 101, 99, 102, 100, 101] },
    { name: "B", values: [103, 104, 102, 105, 103, 104] },
    { name: "C", values: [98, 99, 97, 100, 98, 99] },
  ]);
  const pdf = useCallback((x: number) => fPdf(x, 2, 15), []);
  if (!res.ok) return null;
  return (
    <div className="space-y-2">
      <DensityTailCurve pdf={pdf} xMax={8} stat={res.F} critical={res.fCrit} statLabel={`F = ${fmt(res.F, 2)}`} ariaLabel="F(2, 15) 分布" />
      <p className="text-xs text-[#475569]">
        F(2, 15) 临界值 = {fmt(res.fCrit, 4)}；教材数据 F = {fmt(res.F, 3)}，远在图的右侧之外，P = {fmtP(res.p)}。
      </p>
    </div>
  );
}

function FamilywiseError() {
  const data = useMemo(() => {
    const rng = createRng(83001);
    const reps = 600;
    const n = 10;
    return [2, 3, 4, 5, 6, 7].map((k) => {
      let anyPair = 0;
      let anova = 0;
      for (let r = 0; r < reps; r += 1) {
        const groups = Array.from({ length: k }, () => Array.from({ length: n }, () => normal(100, 1, rng)));
        const means = groups.map((g) => meanOf(g));
        const vars = groups.map((g) => varianceOf(g));
        let hit = false;
        for (let i = 0; i < k && !hit; i += 1) {
          for (let j = i + 1; j < k && !hit; j += 1) {
            const sp2 = (vars[i] + vars[j]) / 2;
            const t = (means[i] - means[j]) / Math.sqrt(sp2 * (2 / n));
            if (2 * tUpperTail(Math.abs(t), 2 * n - 2) <= 0.05) hit = true;
          }
        }
        if (hit) anyPair += 1;
        const a = oneWayAnova(
          groups.map((g, i) => ({ name: String(i), values: g })),
          0.05,
          { posthoc: false },
        );
        if (a.ok && a.reject) anova += 1;
      }
      const m = (k * (k - 1)) / 2;
      return { k: `${k} 组（${m} 对）`, theory: familywiseError(0.05, m) * 100, pairs: (anyPair / reps) * 100, anova: (anova / reps) * 100 };
    });
  }, []);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
        <KindBadge kind="theory" /> 橙线：1 − 0.95ᵐ（把 m 次比较当作独立的近似）
        <KindBadge kind="simulation" /> 柱：所有组真实均值相同，每组 10 件，重复 600 次
      </div>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 12, right: 12, left: -8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="k" tick={{ fontSize: 11, fill: "#334155" }} />
            <YAxis tick={AXIS_TICK} tickFormatter={(v: number) => `${v}%`} />
            <Tooltip formatter={(v) => `${fmt(Number(v), 1)}%`} />
            <Legend />
            <ReferenceLine y={5} stroke="#16A34A" strokeDasharray="4 4" />
            <Bar dataKey="pairs" name="两两 t 检验：至少一次“显著”（模拟）" fill="#FCA5A5" isAnimationActive={false} />
            <Bar dataKey="anova" name="一次 ANOVA：拒绝 H₀（模拟）" fill="#2563EB" isAnimationActive={false} />
            <Line dataKey="theory" name="独立近似 1 − 0.95ᵐ（理论）" stroke="#F97316" strokeWidth={2} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ------------------------------ 第 84 课 ------------------------------ */

const DEFECT_TABLE = [
  [30, 15],
  [20, 35],
  [10, 20],
];

function ChiSquareCurve() {
  const res = chiSquareIndependence(DEFECT_TABLE);
  const pdf = useCallback((x: number) => chiSquarePdf(x, 2), []);
  if (!res.ok) return null;
  return (
    <div className="space-y-2">
      <DensityTailCurve pdf={pdf} xMax={14} stat={res.chi2} critical={res.critical} statLabel={`χ² = ${fmt(res.chi2, 2)}`} ariaLabel="χ²(2) 分布" />
      <p className="text-xs text-[#475569]">
        χ² = {fmt(res.chi2, 4)}，df = 2，P = P(χ² ≥ {fmt(res.chi2, 2)}) = {fmt(res.p, 5)}；临界值 χ²₀.₀₅(2) = {fmt(res.critical, 4)}。
      </p>
    </div>
  );
}

function buildChiSquareNullSim() {
    const r = chiSquareIndependence(DEFECT_TABLE);
    if (!r.ok) return { hist: [], mc: null, res: null };
    // 置换模拟：保持行列总数，统计量分布
    const reps = 2000;
    const rng = createRng(84101);
    const rowLabels: number[] = [];
    const colLabels: number[] = [];
    r.observed.forEach((row, i) => row.forEach((o, j) => {
      for (let t = 0; t < o; t += 1) {
        rowLabels.push(i);
        colLabels.push(j);
      }
    }));
    const stats: number[] = [];
    const sh = [...colLabels];
    for (let rep = 0; rep < reps; rep += 1) {
      for (let i = sh.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        [sh[i], sh[j]] = [sh[j], sh[i]];
      }
      const t = r.observed.map((row) => row.map(() => 0));
      for (let q = 0; q < sh.length; q += 1) t[rowLabels[q]][sh[q]] += 1;
      let s = 0;
      t.forEach((row, i) => row.forEach((o, j) => (s += (o - r.expected[i][j]) ** 2 / r.expected[i][j])));
      stats.push(s);
    }
    const width = 0.5;
    const bins = Array.from({ length: 28 }, (_, i) => ({ lo: i * width, hi: (i + 1) * width, density: 0 }));
    for (const s of stats) {
      const idx = Math.floor(s / width);
      if (idx < bins.length) bins[idx].density += 1 / (reps * width);
    }
    return { hist: bins, mc: monteCarloChiSquare(r, 2000, createRng(84102)), res: r };
}

function ChiSquareNullSim() {
  const { hist, mc, res } = useMemo(() => buildChiSquareNullSim(), []);
  const pdf = useCallback((x: number) => chiSquarePdf(x, 2), []);
  if (!res || !mc) return null;
  return (
    <div className="space-y-2">
      <DensityTailCurve pdf={pdf} xMax={14} histogram={hist} stat={res.chi2} statLabel={`观测 χ² = ${fmt(res.chi2, 2)}`} ariaLabel="独立性假设下模拟卡方值的直方图" />
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
        <span className="flex items-center gap-1">
          <KindBadge kind="theory" /> 卡方近似 P = {fmt(res.p, 5)}
        </span>
        <span className="flex items-center gap-1">
          <KindBadge kind="simulation" /> 2000 次置换中 χ² ≥ 观测值 {mc.exceed} 次，模拟 P = {fmt(mc.p, 4)}
        </span>
      </div>
    </div>
  );
}

/* ------------------------------ 第 85 课 ------------------------------ */

function CorrelationGallery() {
  const panels = useMemo(() => {
    const rng = createRng(85001);
    const xs = Array.from({ length: 30 }, (_, i) => -2 + (4 * (i + 0.5)) / 30);
    const make = (title: string, f: (x: number) => number) => {
      const ys = xs.map(f);
      const r = pearson(xs, ys);
      return { title, xs, ys, r: r.ok ? r.r : Number.NaN };
    };
    return [
      make("强正相关", (x) => 2 * x + normal(0, 0.6, rng)),
      make("中等正相关", (x) => x + normal(0, 1.2, rng)),
      make("几乎无线性相关", () => normal(0, 1, rng)),
      make("中等负相关", (x) => -x + normal(0, 1.2, rng)),
      make("强负相关", (x) => -2 * x + normal(0, 0.6, rng)),
      make("非线性：y ≈ x²", (x) => x * x + normal(0, 0.25, rng)),
    ];
  }, []);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {panels.map((p) => {
        const xMin = Math.min(...p.xs);
        const xMax = Math.max(...p.xs);
        const yMin = Math.min(...p.ys);
        const yMax = Math.max(...p.ys);
        // 坐标取两位小数，避免服务端与浏览器浮点末位不同导致水合不一致
        const sx = (x: number) => Math.round((8 + ((x - xMin) / (xMax - xMin)) * 144) * 100) / 100;
        const sy = (y: number) => Math.round((112 - ((y - yMin) / (yMax - yMin || 1)) * 104) * 100) / 100;
        return (
          <div key={p.title} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2">
            <svg viewBox="0 0 160 120" className="h-auto w-full" role="img" aria-label={`${p.title}散点图`}>
              {p.xs.map((x, i) => (
                <circle key={i} cx={sx(x)} cy={sy(p.ys[i])} r={2.6} fill="#2563EB" fillOpacity={0.75} />
              ))}
            </svg>
            <p className="text-center text-xs text-[#334155]">
              {p.title}：<span className="font-semibold tabular-nums text-[#1D4ED8]">r = {fmt(p.r, 2)}</span>
            </p>
          </div>
        );
      })}
    </div>
  );
}

function CorrelationPvsN() {
  const data = useMemo(() => {
    const ns = [5, 10, 20, 30, 50, 100, 200, 400, 1000];
    const p = (r: number, n: number) => 2 * tUpperTail((r * Math.sqrt(n - 2)) / Math.sqrt(1 - r * r), n - 2);
    return ns.map((n) => ({ n, r1: p(0.1, n), r3: p(0.3, n), r6: p(0.6, n) }));
  }, []);
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="n" type="number" scale="log" domain={[5, 1000]} ticks={[5, 10, 20, 50, 100, 200, 500, 1000]} tick={AXIS_TICK} />
          <YAxis domain={[0, 1]} tick={AXIS_TICK} />
          <Tooltip formatter={(v) => fmtP(Number(v))} labelFormatter={(l) => `n = ${l}`} />
          <Legend />
          <ReferenceLine y={0.05} stroke="#DC2626" strokeDasharray="4 4" label={{ value: "α = 0.05", fill: "#DC2626", fontSize: 11, position: "insideTopRight" }} />
          <Line dataKey="r1" name="r = 0.1" stroke="#94A3B8" strokeWidth={2} isAnimationActive={false} />
          <Line dataKey="r3" name="r = 0.3" stroke="#F97316" strokeWidth={2} isAnimationActive={false} />
          <Line dataKey="r6" name="r = 0.6" stroke="#2563EB" strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function FigureBody({ id }: { id: Phase16FigureData["id"] }) {
  switch (id) {
    case "one-sample-curve":
      return <OneSampleCurve />;
    case "one-sample-p-vs-n":
      return <OneSamplePvsN />;
    case "welch-vs-pooled":
      return <WelchVsPooled />;
    case "two-population-overlap":
      return <TwoPopulationOverlap />;
    case "anova-f-curve":
      return <AnovaFCurve />;
    case "familywise-error":
      return <FamilywiseError />;
    case "chi-square-curve":
      return <ChiSquareCurve />;
    case "chi-square-null-sim":
      return <ChiSquareNullSim />;
    case "correlation-gallery":
      return <CorrelationGallery />;
    case "correlation-p-vs-n":
      return <CorrelationPvsN />;
    default:
      return null;
  }
}

export function Phase16Figure({ figure, index }: Phase16FigureProps) {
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
