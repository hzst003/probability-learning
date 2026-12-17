"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { Notice, StatCard } from "../../phase05/interactive/ui";
import { ContributionChart } from "../../phase08/charts/ContributionChart";
import { fmt, fmtPercent, niceAxis } from "../../phase08/utils/stats";
import { PairScatter } from "../charts/PairScatter";
import { OUTPUT_A, OUTPUT_B } from "../interactive/CorrelationLab";
import { SALES_DRINK, SALES_SNACK } from "../interactive/CovarianceLab";
import type { Phase09Figure as Phase09FigureData, Phase09FigureId } from "../types";
import {
  DEFAULT_PLANS,
  DEFAULT_PRICE,
  type JointCell,
  type ProductionPreset,
  calculateCombinedVariance,
  calculateVariance,
  describeCorrelation,
  evaluatePlan,
  generateConfounded,
  generateProductionData,
  jointExpectation,
  leastSquaresLine,
  marginal,
  calculateExpectation,
  pairStats,
  partialCorrelation,
  calculateCorrelation,
} from "../utils/moments";

const BLUE = "#2563EB";
const ORANGE = "#F97316";
const GREEN = "#16A34A";
const RED = "#DC2626";

/* ------------------------------------------------------------------ */
/* 第 46 课                                                             */
/* ------------------------------------------------------------------ */

const JOINT: JointCell[] = [
  { x: 10, y: 5, probability: 0.4 },
  { x: 10, y: 15, probability: 0.1 },
  { x: 20, y: 5, probability: 0.1 },
  { x: 20, y: 15, probability: 0.4 },
];

function JointExpectation() {
  const ex = calculateExpectation(marginal(JOINT, "x"));
  const ey = calculateExpectation(marginal(JOINT, "y"));
  const exy = jointExpectation(JOINT, (x, y) => x + y);
  return (
    <div className="space-y-3">
      <ContributionChart
        data={[
          { label: "E(X)", value: ex, color: BLUE },
          { label: "E(Y)", value: ey, color: BLUE },
          { label: "E(X+Y)", value: exy, color: GREEN },
        ]}
        unit="百元"
        yTitle="期望（百元）"
        valueName="期望"
        ariaLabel="E(X)、E(Y) 与 E(X+Y) 的对比柱状图"
      />
      <p className="text-sm leading-7 text-[#475569]">
        这里 X、Y 并不独立（联合分布里 $P(10,5)=0.4\ne P(X=10)P(Y=5)=0.25$），但 {fmt(ex, 0)} + {fmt(ey, 0)} = {fmt(ex + ey, 0)} 仍然等于 E(X+Y)={fmt(exy, 0)}。
      </p>
    </div>
  );
}

function LinearTerms() {
  const ex = calculateExpectation(marginal(JOINT, "x"));
  const ey = calculateExpectation(marginal(JOINT, "y"));
  const direct = jointExpectation(JOINT, (x, y) => 2 * x + 3 * y + 100);
  const parts = [2 * ex, 3 * ey, 100];
  return (
    <div className="space-y-3">
      <ContributionChart
        data={[
          { label: "2·E(X)", value: parts[0], color: BLUE },
          { label: "3·E(Y)", value: parts[1], color: BLUE },
          { label: "固定金额", value: parts[2], color: ORANGE },
        ]}
        total={parts[0] + parts[1] + parts[2]}
        totalLabel="E(2X+3Y+100)"
        unit="百元"
        yTitle="每项的贡献"
        valueName="数值"
        ariaLabel="E(2X+3Y+100) 各项的来源"
      />
      <p className="text-sm leading-7 text-[#475569]">
        三项之和 {fmt(parts[0], 0)}+{fmt(parts[1], 0)}+{fmt(parts[2], 0)}={fmt(parts[0] + parts[1] + parts[2], 0)}；逐格计算 $\sum(2x+3y+100)P(x,y)$ 得到 {fmt(direct, 0)}，两种方法一致。
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 47 课                                                             */
/* ------------------------------------------------------------------ */

const BASE = [98, 100, 102];

function DotRow({ values, y, color, label, lo, hi }: { values: number[]; y: number; color: string; label: string; lo: number; hi: number }) {
  const left = 60;
  const right = 600;
  const px = (v: number) => left + ((v - lo) / (hi - lo)) * (right - left);
  const m = values.reduce((s, v) => s + v, 0) / values.length;
  return (
    <g>
      <text x={4} y={y + 4} fontSize={12} fill="#475569">
        {label}
      </text>
      <line x1={left} x2={right} y1={y} y2={y} stroke="#E2E8F0" />
      <line x1={px(m)} x2={px(m)} y1={y - 26} y2={y + 26} stroke={color} strokeDasharray="4 3" />
      <text x={px(m)} y={y - 30} fontSize={11} textAnchor="middle" fill={color}>
        平均 {fmt(m, 0)}
      </text>
      {values.map((v) => (
        <g key={v}>
          <line x1={px(v)} x2={px(m)} y1={y} y2={y} stroke={color} strokeOpacity={0.5} strokeWidth={3} />
          <circle cx={px(v)} cy={y} r={7} fill={color} />
          <text x={px(v)} y={y + 24} fontSize={11} textAnchor="middle" fill="#475569">
            {v}
          </text>
        </g>
      ))}
    </g>
  );
}

function ShiftInvariant() {
  const shifted = BASE.map((v) => v + 10);
  const v0 = calculateVariance(BASE) ?? 0;
  const v1 = calculateVariance(shifted) ?? 0;
  return (
    <div className="space-y-3">
      <svg viewBox="0 0 640 170" className="w-full" role="img" aria-label="数据加上 10 之后整体平移，各点到平均值的距离不变">
        <DotRow values={BASE} y={55} color={BLUE} label="原数据" lo={94} hi={114} />
        <DotRow values={shifted} y={130} color={ORANGE} label="每个 +10" lo={94} hi={114} />
      </svg>
      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard label="原数据的方差" tone="blue" value={fmt(v0, 4)} hint="（4+0+4）÷3 = 8/3" />
        <StatCard label="每个加 10 后的方差" tone="orange" value={fmt(v1, 4)} hint="平移不改变各点到平均值的距离" />
      </div>
    </div>
  );
}

function ScaleVariance() {
  const doubled = BASE.map((v) => v * 2);
  const shifted = BASE.map((v) => v + 10);
  const vars = [calculateVariance(BASE) ?? 0, calculateVariance(shifted) ?? 0, calculateVariance(doubled) ?? 0];
  return (
    <div className="space-y-3">
      <ContributionChart
        data={[
          { label: "原数据 Var(X)", value: vars[0], color: BLUE },
          { label: "加 10：Var(X+10)", value: vars[1], color: BLUE },
          { label: "乘 2：Var(2X)", value: vars[2], color: ORANGE },
        ]}
        unit="元²"
        yTitle="方差"
        digits={3}
        valueName="方差"
        ariaLabel="加常数与乘倍数对方差的不同影响"
      />
      <p className="text-sm leading-7 text-[#475569]">
        乘以 2 之后方差是原来的 {fmt(vars[2] / vars[0], 0)} 倍（2² = 4），而标准差只是 2 倍。
      </p>
    </div>
  );
}

function CovEffect() {
  const sdA = 0.5;
  const sdB = 0.3;
  const [rho, setRho] = useState(0.8);
  const data = useMemo(
    () =>
      Array.from({ length: 21 }, (_, i) => {
        const r = -1 + i * 0.1;
        return { rho: Math.round(r * 10) / 10, variance: calculateCombinedVariance(sdA * sdA, sdB * sdB, r * sdA * sdB) };
      }),
    [],
  );
  const naive = sdA * sdA + sdB * sdB;
  const current = calculateCombinedVariance(sdA * sdA, sdB * sdB, rho * sdA * sdB);
  const axis = niceAxis(0, 0.7, 7);
  return (
    <div className="space-y-3">
      <SliderField label="两道工序误差的相关系数 ρ" value={rho} min={-1} max={1} step={0.1} format={(v) => fmt(v, 1)} onChange={setRho} />
      <div role="img" aria-label="总方差随相关系数变化的折线图" className="w-full">
        <ResponsiveContainer width="100%" height={280} initialDimension={{ width: 640, height: 280 }}>
          <LineChart data={data} margin={{ top: 16, right: 20, bottom: 26, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="rho" type="number" domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} tick={{ fontSize: 11, fill: "#475569" }} label={{ value: "相关系数 ρ", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }} />
            <YAxis domain={axis.domain} ticks={axis.ticks} tick={{ fontSize: 11, fill: "#475569" }} width={48} tickFormatter={(v: number) => fmt(v, 1)} label={{ value: "Var(X+Y)（mm²）", angle: -90, position: "insideLeft", offset: 10, fontSize: 12, fill: "#64748B" }} />
            <Tooltip formatter={(value) => [fmt(Number(value), 3), "总方差"]} labelFormatter={(l) => `ρ = ${fmt(Number(l), 1)}`} />
            <ReferenceLine y={naive} stroke={RED} strokeDasharray="5 4" label={{ value: `忽略协方差 ${fmt(naive, 2)}`, position: "insideBottomRight", fill: RED, fontSize: 11 }} />
            <Line dataKey="variance" stroke={BLUE} strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <ReferenceDot x={rho} y={current} r={6} fill={ORANGE} stroke="white" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm leading-7 text-[#475569]">
        当前 ρ = {fmt(rho, 1)}：Var(X+Y) = {fmt(sdA * sdA, 2)} + {fmt(sdB * sdB, 2)} + 2×({fmt(rho * sdA * sdB, 3)}) = <span className="font-semibold text-[#1D4ED8]">{fmt(current, 3)}</span>。
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 48 课                                                             */
/* ------------------------------------------------------------------ */

function SignQuadrants() {
  const stats = pairStats(SALES_DRINK, SALES_SNACK);
  return (
    <div className="space-y-3">
      <PairScatter
        xs={SALES_DRINK}
        ys={SALES_SNACK}
        xLabel="饮料销量（件）"
        yLabel="零食销量（件）"
        showMeans
        showQuadrants
        colorByProduct
        showIndex
        ariaLabel="饮料与零食销量散点图，按偏差乘积正负分象限着色"
      />
      <p className="text-sm leading-7 text-[#475569]">
        偏差乘积为正的点 {stats.products.filter((p) => p > 0).length} 个，为负的点 {stats.products.filter((p) => p < 0).length} 个；平均线交点是 ({fmt(stats.meanX, 0)}, {fmt(stats.meanY, 0)})。
      </p>
    </div>
  );
}

function ProductBars() {
  const stats = pairStats(SALES_DRINK, SALES_SNACK);
  return (
    <div className="space-y-3">
      <ContributionChart
        data={stats.products.map((p, i) => ({ label: `第 ${i + 1} 天`, value: p }))}
        total={stats.covPopulation ?? 0}
        totalLabel="Cov"
        unit="件²"
        yTitle="偏差乘积（件²）"
        valueName="偏差乘积"
        ariaLabel="每一天的偏差乘积及其平均值"
      />
      <p className="text-sm leading-7 text-[#475569]">
        乘积之和 {fmt(stats.sumProducts, 0)}，除以 {stats.n} 天得 Cov = <span className="font-semibold text-[#1D4ED8]">{fmt(stats.covPopulation ?? 0, 2)}</span>。
      </p>
    </div>
  );
}

function ZeroCovNonlinear() {
  const xs = [6, 7, 8, 9, 10, 11, 12, 13, 14];
  const ys = xs.map((x) => 20 + (x - 10) * (x - 10));
  const stats = pairStats(xs, ys);
  return (
    <div className="space-y-3">
      <PairScatter xs={xs} ys={ys} xLabel="x" yLabel="y = 20 + (x−10)²" showMeans showIndex={false} ariaLabel="y 完全由 x 决定的抛物线形数据，协方差为 0" />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="协方差 Cov(X,Y)" tone="orange" value={fmt(stats.covPopulation ?? 0, 4)} />
        <StatCard label="相关系数 ρ" tone="orange" value={stats.correlation === null ? "无法计算" : fmt(stats.correlation, 4)} />
        <StatCard label="关系" tone="blue" value="y 由 x 完全决定" hint="曲线关系，协方差看不见" />
      </div>
      <Notice tone="orange">Cov = 0 只说明没有“线性”共同变化，不等于相互独立。</Notice>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 49 课                                                             */
/* ------------------------------------------------------------------ */

function UnitScale() {
  const rows = [
    { label: "设备 A 用“件”", scale: 1 },
    { label: "设备 A 用“百件”", scale: 0.01 },
    { label: "设备 A 用“千件”", scale: 0.001 },
  ].map((r) => {
    const xs = OUTPUT_A.map((v) => v * r.scale);
    const s = pairStats(xs, OUTPUT_B);
    return { ...r, cov: s.covPopulation, sd: s.sdX, rho: s.correlation };
  });
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[480px] text-right text-sm tabular-nums">
          <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
            <tr>
              <th className="px-3 py-2 text-left">单位</th>
              <th className="px-3 py-2">Cov(X,Y)</th>
              <th className="px-3 py-2">σ_X</th>
              <th className="px-3 py-2">ρ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-[#F1F5F9]">
                <td className="px-3 py-1.5 text-left text-[#334155]">{r.label}</td>
                <td className="px-3 py-1.5">{fmt(r.cov ?? 0, 5)}</td>
                <td className="px-3 py-1.5">{fmt(r.sd ?? 0, 5)}</td>
                <td className="px-3 py-1.5 font-semibold text-[#166534]">{r.rho === null ? "—" : fmt(r.rho, 4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm leading-7 text-[#475569]">协方差和标准差随单位一起缩小，相除之后相关系数始终相同。</p>
    </div>
  );
}

const GALLERY: { preset: ProductionPreset; title: string }[] = [
  { preset: "strongPositive", title: "强正相关" },
  { preset: "weakPositive", title: "弱正相关" },
  { preset: "strongNegative", title: "强负相关" },
  { preset: "nearZero", title: "接近零线性相关" },
];

function RhoGallery() {
  const panels = useMemo(
    () =>
      GALLERY.map((g) => {
        const d = generateProductionData(g.preset, 40, 2026);
        return { ...g, ...d, rho: calculateCorrelation(d.xs, d.ys) };
      }),
    [],
  );
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {panels.map((p) => (
        <div key={p.preset} className="space-y-1">
          <p className="text-sm font-semibold text-[#0F172A]">
            {p.title}：{p.rho === null ? "—" : `ρ = ${fmt(p.rho, 3)}`}（{describeCorrelation(p.rho).label}）
          </p>
          <PairScatter xs={p.xs} ys={p.ys} xLabel="设备 A（件）" yLabel="设备 B（件）" digits={0} showRegression height={240} pointRadius={3.5} badge={p.rho === null ? undefined : `ρ = ${fmt(p.rho, 2)}`} ariaLabel={`${p.title}的散点图`} />
        </div>
      ))}
    </div>
  );
}

function Confounder() {
  const [noise, setNoise] = useState(120);
  const data = useMemo(() => generateConfounded(30, noise, 49), [noise]);
  const raw = calculateCorrelation(data.a, data.b);
  const partial = partialCorrelation(data.a, data.b, data.hours);
  const rTA = calculateCorrelation(data.hours, data.a);
  const rTB = calculateCorrelation(data.hours, data.b);
  const line = leastSquaresLine(data.a, data.b);
  return (
    <div className="space-y-3">
      <SliderField label="每天的随机干扰大小（件）" value={noise} min={20} max={300} step={10} format={(v) => `${v} 件`} onChange={setNoise} hint="干扰越大，两台设备与“工作时间”的联系越弱，整体相关也随之下降。" />
      <div className="grid gap-4 lg:grid-cols-2">
        <PairScatter xs={data.a} ys={data.b} xLabel="设备 A 产量（件）" yLabel="设备 B 产量（件）" digits={0} showRegression height={280} pointRadius={4} ariaLabel="设备 A 与设备 B 的产量散点图" badge={raw === null ? undefined : `ρ = ${fmt(raw, 3)}`} />
        <PairScatter xs={data.hours} ys={data.a} xLabel="每天工作时间（小时）" yLabel="设备 A 产量（件）" digits={1} showRegression height={280} pointRadius={4} ariaLabel="工作时间与设备 A 产量的散点图" badge={rTA === null ? undefined : `ρ = ${fmt(rTA, 3)}`} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="A、B 整体相关系数" tone="blue" value={raw === null ? "无法计算" : fmt(raw, 3)} hint={line ? `回归斜率 ${fmt(line.slope, 2)}` : undefined} />
        <StatCard label="扣除工作时间后 A、B 的相关" tone="orange" value={partial === null ? "无波动，无法计算" : fmt(partial, 3)} hint="只看“同样工作时间下”的差别" />
        <StatCard label="工作时间与 A 的相关" tone="slate" value={rTA === null ? "—" : fmt(rTA, 3)} />
        <StatCard label="工作时间与 B 的相关" tone="slate" value={rTB === null ? "—" : fmt(rTB, 3)} />
      </div>
      <Notice tone="orange">A 与 B 的产量没有任何直接影响，高相关完全来自“工作时间”这个共同原因。扣除它之后，相关系数几乎为 0——这就是“相关不等于因果”。</Notice>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 50 课                                                             */
/* ------------------------------------------------------------------ */

function VarVsRho() {
  const plan = DEFAULT_PLANS[0];
  const data = useMemo(
    () =>
      Array.from({ length: 21 }, (_, i) => {
        const rho = Math.round((-1 + i * 0.1) * 10) / 10;
        return { rho, variance: evaluatePlan({ ...plan, rho }, DEFAULT_PRICE).varTotal };
      }),
    [plan],
  );
  const now = evaluatePlan(plan, DEFAULT_PRICE);
  const axis = niceAxis(0, Math.max(...data.map((d) => d.variance)) * 1.05, 6);
  return (
    <div className="space-y-3">
      <div role="img" aria-label="方案 A 的总产量方差随两台设备相关系数变化的折线图" className="w-full">
        <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
          <LineChart data={data} margin={{ top: 16, right: 20, bottom: 26, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="rho" type="number" domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} tick={{ fontSize: 11, fill: "#475569" }} label={{ value: "两台设备的相关系数 ρ", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }} />
            <YAxis domain={axis.domain} ticks={axis.ticks} tick={{ fontSize: 11, fill: "#475569" }} width={60} tickFormatter={(v: number) => fmt(v, 0)} label={{ value: "Var(T)（件²）", angle: -90, position: "insideLeft", offset: 10, fontSize: 12, fill: "#64748B" }} />
            <Tooltip formatter={(value) => [`${fmt(Number(value), 0)} 件²`, "总产量方差"]} labelFormatter={(l) => `ρ = ${fmt(Number(l), 1)}`} />
            <Line dataKey="variance" stroke={BLUE} strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <ReferenceDot x={plan.rho} y={now.varTotal} r={7} fill={RED} stroke="white" label={{ value: `ρ=${plan.rho}：${fmt(now.varTotal, 0)}`, position: "top", fill: RED, fontSize: 12 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm leading-7 text-[#475569]">
        方案 A（σ={plan.sdPerHour}，h={plan.hours}）：Var(T) = h·2σ²(1+ρ) = {plan.hours}×2×{plan.sdPerHour * plan.sdPerHour}×(1+ρ)。ρ=−1 时两台设备完全抵消，方差为 0；ρ=1 时方差最大。
      </p>
    </div>
  );
}

function NaiveVsTrue() {
  const rows = DEFAULT_PLANS.map((p) => {
    const r = evaluatePlan(p, DEFAULT_PRICE);
    const naive = Math.sqrt(p.hours * r.varHourNaive);
    return { name: p.name, naive, actual: r.sdTotal, gap: r.sdTotal > 0 ? (r.sdTotal - naive) / r.sdTotal : 0 };
  });
  return (
    <div className="space-y-3">
      <div role="img" aria-label="忽略协方差与加上协方差后总产量标准差的对比" className="w-full">
        <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
          <BarChart data={rows} margin={{ top: 16, right: 20, bottom: 8, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
            <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={48} tickFormatter={(v: number) => fmt(v, 0)} label={{ value: "σ(T)（件）", angle: -90, position: "insideLeft", offset: 10, fontSize: 12, fill: "#64748B" }} />
            <Tooltip formatter={(value, name) => [`${fmt(Number(value), 1)} 件`, String(name)]} cursor={{ fill: "#EFF6FF" }} />
            <Legend verticalAlign="top" height={26} />
            <Bar dataKey="naive" name="忽略协方差（错误）" fill="#94A3B8" isAnimationActive={false} radius={[3, 3, 0, 0]} />
            <Bar dataKey="actual" name="加上 2Cov（正确）" fill={ORANGE} isAnimationActive={false} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="grid gap-2 text-sm sm:grid-cols-3">
        {rows.map((r) => (
          <li key={r.name} className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-3 text-[#7C2D12]">
            <p className="font-semibold">{r.name}</p>
            <p>低估了 {fmtPercent(r.gap, 1)}（{fmt(r.naive, 1)} → {fmt(r.actual, 1)} 件）</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function renderFigure(id: Phase09FigureId) {
  switch (id) {
    case "joint-expectation":
      return <JointExpectation />;
    case "linear-terms":
      return <LinearTerms />;
    case "shift-invariant":
      return <ShiftInvariant />;
    case "scale-variance":
      return <ScaleVariance />;
    case "cov-effect":
      return <CovEffect />;
    case "sign-quadrants":
      return <SignQuadrants />;
    case "product-bars":
      return <ProductBars />;
    case "zero-cov-nonlinear":
      return <ZeroCovNonlinear />;
    case "unit-scale":
      return <UnitScale />;
    case "rho-gallery":
      return <RhoGallery />;
    case "confounder":
      return <Confounder />;
    case "var-vs-rho":
      return <VarVsRho />;
    case "naive-vs-true":
      return <NaiveVsTrue />;
    default:
      return null;
  }
}

interface Phase09FigureProps {
  figure: Phase09FigureData;
  index: number;
}

export function Phase09Figure({ figure, index }: Phase09FigureProps) {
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
