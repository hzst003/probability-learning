"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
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
import { SliderField } from "../../phase03/components/SliderField";
import { Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { ContributionChart } from "../charts/ContributionChart";
import { PmfChart } from "../charts/PmfChart";
import { ProductScatter } from "../charts/ProductScatter";
import type { Phase08Figure as Phase08FigureData, Phase08FigureId } from "../types";
import {
  contributions,
  deviations,
  expectation,
  fmt,
  fmtPercent,
  mean,
  normalPdf,
  populationVariance,
  sliceExpectation,
  squaredDeviations,
  type Outcome,
} from "../utils/stats";

/* ------------------------------------------------------------------ */
/* 第 41 课                                                             */
/* ------------------------------------------------------------------ */

const PROFIT: Outcome[] = [
  { label: "盈利 100 元", value: 100, probability: 0.5 },
  { label: "盈利 50 元", value: 50, probability: 0.3 },
  { label: "亏损 20 元", value: -20, probability: 0.2 },
];

function ProfitContrib() {
  const parts = contributions(PROFIT);
  const e = expectation(PROFIT);
  return (
    <div className="space-y-3">
      <ContributionChart
        data={PROFIT.map((o, i) => ({ label: `${o.label}（P=${o.probability}）`, value: parts[i] }))}
        total={e}
        totalLabel="E(X)"
        unit="元"
        yTitle="对期望的贡献（元）"
        valueName="收益 × 概率"
        ariaLabel="三种销售结果对数学期望的贡献"
      />
      <p className="text-sm leading-7 text-[#475569]">
        三根柱子的高度分别是 100×0.5=50、50×0.3=15、(−20)×0.2=−4。把它们“叠起来”（正的加、负的减）得到 50+15−4=<span className="font-semibold text-[#1D4ED8]">{fmt(e, 0)}</span>，这就是蓝色虚线标出的数学期望。
      </p>
    </div>
  );
}

function ProfitBalance() {
  const e = expectation(PROFIT);
  return (
    <div className="space-y-3">
      <PmfChart
        data={PROFIT.map((o) => ({ x: o.value, probability: o.probability }))}
        expected={e}
        xTitle="单件产品收益 X（元）"
        unit="元"
        ariaLabel="收益分布与数学期望位置"
      />
      <p className="text-sm leading-7 text-[#475569]">
        把“概率”想成重量：柱子越高越重。期望 E(X)=61 就是这根“跷跷板”的支点：它偏向 100 这一侧，因为 100 元出现的概率最大（0.5）；
        但 61 本身并不是任何一件产品的真实收益——它是长期平均。
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 42 课                                                             */
/* ------------------------------------------------------------------ */

const LOTTERY_COST = 10;
const LOTTERY: { label: string; bonus: number; probability: number }[] = [
  { label: "一等奖", bonus: 100, probability: 0.05 },
  { label: "二等奖", bonus: 30, probability: 0.15 },
  { label: "三等奖", bonus: 10, probability: 0.3 },
  { label: "未中奖", bonus: 0, probability: 0.5 },
];
const LOTTERY_OUTCOMES: Outcome[] = LOTTERY.map((o) => ({ label: o.label, value: o.bonus - LOTTERY_COST, probability: o.probability }));

function LotteryNet() {
  const [view, setView] = useState<"bonus" | "net">("net");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="显示内容">
        <Chip active={view === "bonus"} onClick={() => setView("bonus")}>
          奖金（不含成本）
        </Chip>
        <Chip active={view === "net"} onClick={() => setView("net")}>
          净收益 = 奖金 − 10
        </Chip>
      </div>
      <ContributionChart
        data={LOTTERY.map((o) =>
          view === "bonus" ? { label: o.label, value: o.bonus, color: "#2563EB" } : { label: o.label, value: o.bonus - LOTTERY_COST },
        )}
        unit="元"
        yTitle={view === "bonus" ? "奖金（元）" : "净收益（元）"}
        valueName={view === "bonus" ? "奖金" : "净收益"}
        ariaLabel="各奖项的奖金与净收益"
        digits={0}
      />
      <p className="text-sm leading-7 text-[#475569]">
        {view === "bonus"
          ? "只看奖金，所有结果都是 0 或正数，看起来“不会亏”。这是错觉：每次抽奖都要先付 10 元成本。"
          : "扣掉成本后，三等奖刚好回本（净收益 0），未中奖净亏 10 元。随机变量 X 取的是净收益，不是奖金。"}
      </p>
    </div>
  );
}

function LotteryPmf() {
  const e = expectation(LOTTERY_OUTCOMES);
  return (
    <div className="space-y-3">
      <PmfChart
        data={LOTTERY_OUTCOMES.map((o) => ({ x: o.value, probability: o.probability }))}
        expected={e}
        xTitle="单次抽奖净收益 X（元）"
        unit="元"
        ariaLabel="抽奖净收益分布与数学期望位置"
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="盈利概率（净收益 > 0）" tone="green" value={fmtPercent(0.2, 0)} hint="一等奖 + 二等奖" />
        <StatCard label="持平概率（净收益 = 0）" tone="slate" value={fmtPercent(0.3, 0)} />
        <StatCard label="亏损概率（净收益 < 0）" tone="red" value={fmtPercent(0.5, 0)} hint="未中奖" />
      </div>
      <p className="text-sm leading-7 text-[#475569]">
        期望 E(X)=2.5 元为正，但有一半的概率亏 10 元：蓝色虚线在“平衡点”的位置，并不意味着每次抽奖都会落在它附近。
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 43 课                                                             */
/* ------------------------------------------------------------------ */

const UNIFORM_DENSITY = (x: number): number => (x >= 99 && x <= 101 ? 0.5 : 0);

function RiemannSlices() {
  const [k, setK] = useState(4);
  const [anchor, setAnchor] = useState<"left" | "mid">("left");
  const { slices, sum } = useMemo(() => sliceExpectation(UNIFORM_DENSITY, 99, 101, k, anchor), [k, anchor]);
  const width = 2 / k;
  const data = slices.map((s) => ({ x: s.x.toFixed(2), contribution: s.contribution, probability: s.probability }));
  const error = 100 - sum;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <SliderField label="把 99~101 mm 切成几个小段 k" value={k} min={1} max={100} step={1} format={(v) => `${v} 段`} onChange={setK} />
        <div className="space-y-1">
          <p className="text-sm text-[#475569]">每个小段用哪个长度当代表值 x</p>
          <div className="flex gap-2" role="group" aria-label="代表值">
            <Chip active={anchor === "left"} onClick={() => setAnchor("left")}>
              小段左端点
            </Chip>
            <Chip active={anchor === "mid"} onClick={() => setAnchor("mid")}>
              小段中点
            </Chip>
          </div>
        </div>
      </div>
      <div role="img" aria-label="每个小段对期望的贡献" className="w-full">
        <ResponsiveContainer width="100%" height={260} initialDimension={{ width: 640, height: 260 }}>
          <BarChart data={data} margin={{ top: 14, right: 16, bottom: 24, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="x"
              interval={k > 12 ? Math.ceil(k / 8) - 1 : 0}
              tick={{ fontSize: 11, fill: "#475569" }}
              label={{ value: "代表值 x（mm）", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
            />
            <YAxis
              domain={[0, "auto"]}
              tick={{ fontSize: 11, fill: "#475569" }}
              width={52}
              tickFormatter={(v: number) => fmt(v, 1)}
              label={{ value: "x·f(x)·Δx", angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }}
            />
            <Tooltip formatter={(value, name) => [fmt(Number(value), 4), String(name)]} cursor={{ fill: "#EFF6FF" }} />
            <Bar dataKey="contribution" name="该小段的贡献 x·f(x)·Δx" fill="#2563EB" isAnimationActive={false} radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="小段宽度 Δx" tone="slate" value={`${fmt(width, 4)} mm`} />
        <StatCard label="每段概率 f(x)·Δx" tone="slate" value={fmt(0.5 * width, 4)} hint="f(x)=0.5" />
        <StatCard label="所有贡献之和 Σ" tone="blue" value={`${fmt(sum, 4)} mm`} />
        <StatCard label="与积分结果 100 的差" tone={Math.abs(error) < 1e-9 ? "green" : "orange"} value={`${fmt(error, 4)} mm`} />
      </div>
      <Notice tone="blue">
        每个小段的概率约为 f(x)·Δx，对期望的贡献是 x·f(x)·Δx，全部加起来就是“离散加权平均”。{anchor === "left" ? "用左端点时，每段的代表值都偏小一点，所以总和略小于 100；" : "用中点时，每段的代表值左右抵消，总和恰好等于 100；"}
        段数 k 越大、Δx 越小，总和就越接近积分的精确值 100。
      </Notice>
    </div>
  );
}

function UniformMidpoint() {
  const [a, setA] = useState(99);
  const [b, setB] = useState(101);
  const mid = (a + b) / 2;
  const h = 1 / (b - a);
  const lo = 96;
  const hi = 104;
  const data = [
    { x: lo, y: 0 },
    { x: a, y: h },
    { x: b, y: 0 },
    { x: hi, y: 0 },
  ];

  function changeA(v: number) {
    setA(Math.min(v, b - 0.4));
  }
  function changeB(v: number) {
    setB(Math.max(v, a + 0.4));
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <SliderField label="最小长度 a" value={a} min={96} max={103} step={0.1} format={(v) => `${v.toFixed(1)} mm`} onChange={changeA} />
        <SliderField label="最大长度 b" value={b} min={97} max={104} step={0.1} format={(v) => `${v.toFixed(1)} mm`} onChange={changeB} />
      </div>
      <div role="img" aria-label="均匀分布密度曲线与区间中点" className="w-full">
        <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 640, height: 240 }}>
          <AreaChart data={data} margin={{ top: 22, right: 16, bottom: 24, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis
              type="number"
              dataKey="x"
              domain={[lo, hi]}
              ticks={[96, 98, 100, 102, 104]}
              tick={{ fontSize: 11, fill: "#475569" }}
              label={{ value: "产品长度 x（mm）", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }}
            />
            <YAxis domain={[0, 2.6]} tick={{ fontSize: 11, fill: "#475569" }} width={44} tickFormatter={(v: number) => fmt(v, 1)} label={{ value: "f(x)", angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }} />
            <Tooltip formatter={(value) => [fmt(Number(value), 3), "f(x)"]} labelFormatter={(l) => `x = ${fmt(Number(l), 2)} mm`} />
            <Area type="stepAfter" dataKey="y" name="密度 f(x)" stroke="#F59E0B" strokeWidth={2.5} fill="#FDE68A" fillOpacity={0.7} isAnimationActive={false} />
            <ReferenceLine x={mid} stroke="#2563EB" strokeWidth={2} strokeDasharray="6 4" label={{ value: `E(X)=${fmt(mid, 2)}`, position: "top", fontSize: 12, fill: "#1D4ED8" }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm leading-7 text-[#475569]">
        均匀分布的密度是一个高度为 <RichText text={`$\\dfrac{1}{b-a}=${fmt(h, 3)}$`} /> 的矩形，左右完全对称，所以“平衡点”就在正中间：
        <RichText text={` $E(X)=\\dfrac{${fmt(a, 1)}+${fmt(b, 1)}}{2}=${fmt(mid, 2)}$`} /> mm。拖动 a、b，蓝色虚线始终在矩形的中点。
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 44 课                                                             */
/* ------------------------------------------------------------------ */

const LINE_A = [99, 100, 101, 100, 100];
const LINE_B = [95, 100, 105, 100, 100];

function DeviationSquares() {
  const [view, setView] = useState<"dev" | "sq">("dev");
  const devA = deviations(LINE_A);
  const devB = deviations(LINE_B);
  const sqA = squaredDeviations(LINE_A);
  const sqB = squaredDeviations(LINE_B);
  const rows = LINE_A.map((_, i) => ({
    name: `第 ${i + 1} 件`,
    a: view === "dev" ? devA[i] : sqA[i],
    b: view === "dev" ? devB[i] : sqB[i],
  }));
  const sum = (xs: number[]) => xs.reduce((s, v) => s + v, 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="显示内容">
        <Chip active={view === "dev"} onClick={() => setView("dev")}>
          偏差 xᵢ − μ
        </Chip>
        <Chip active={view === "sq"} onClick={() => setView("sq")}>
          偏差平方 (xᵢ − μ)²
        </Chip>
      </div>
      <div role="img" aria-label="两条生产线的偏差与偏差平方" className="w-full">
        <ResponsiveContainer width="100%" height={260} initialDimension={{ width: 640, height: 260 }}>
          <BarChart data={rows} margin={{ top: 14, right: 16, bottom: 8, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} interval={0} />
            <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={46} domain={view === "dev" ? [-6, 6] : [0, 28]} label={{ value: view === "dev" ? "偏差（mm）" : "偏差平方（mm²）", angle: -90, position: "insideLeft", offset: 12, fontSize: 12, fill: "#64748B" }} />
            <Tooltip formatter={(value, name) => [fmt(Number(value), 1), String(name)]} cursor={{ fill: "#EFF6FF" }} />
            <Legend verticalAlign="top" height={26} />
            <ReferenceLine y={0} stroke="#64748B" />
            <Bar dataKey="a" name="生产线 A" fill="#2563EB" isAnimationActive={false} radius={[3, 3, 0, 0]} />
            <Bar dataKey="b" name="生产线 B" fill="#F97316" isAnimationActive={false} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard
          label={view === "dev" ? "偏差之和（A / B）" : "偏差平方之和（A / B）"}
          tone={view === "dev" ? "red" : "green"}
          value={view === "dev" ? `${fmt(sum(devA), 0)} / ${fmt(sum(devB), 0)}` : `${fmt(sum(sqA), 0)} / ${fmt(sum(sqB), 0)}`}
          hint={view === "dev" ? "正负偏差相互抵消，和为 0，看不出差别。" : "平方后全是非负数，不会抵消，B 明显更大。"}
        />
        <StatCard label="方差（平方和 ÷ 5）A / B" tone="blue" value={`${fmt(populationVariance(LINE_A), 1)} / ${fmt(populationVariance(LINE_B), 1)}`} hint="B 的方差是 A 的 25 倍" />
      </div>
    </div>
  );
}

function SpreadCompare() {
  const stats = {
    muA: mean(LINE_A),
    varA: populationVariance(LINE_A),
    varB: populationVariance(LINE_B),
  };
  return (
    <div className="space-y-3">
      <div className="grid gap-4 lg:grid-cols-2">
        <ProductScatter
          series={[
            { name: "生产线 A", color: "#2563EB", values: LINE_A },
            { name: "生产线 B", color: "#F97316", values: LINE_B },
          ]}
          yDomain={[93, 107]}
          lines={[{ y: stats.muA, label: "平均值 100", color: "#16A34A", position: "insideTopRight" }]}
          ariaLabel="两条生产线的产品长度散点图（平均值相同）"
          height={250}
        />
        <ContributionChart
          data={[
            { label: "生产线 A", value: stats.varA, color: "#2563EB" },
            { label: "生产线 B", value: stats.varB, color: "#F97316" },
          ]}
          unit="mm²"
          yTitle="方差（mm²）"
          valueName="方差"
          ariaLabel="两条生产线的方差对比"
          height={250}
        />
      </div>
      <p className="text-sm leading-7 text-[#475569]">
        左图：两组点围绕同一条平均值线（100 mm），A 的点紧贴着线，B 的点离线更远；右图把“离线有多远”压缩成一个数——方差（A=0.4，B=10）。
        平均值告诉我们“中心在哪里”，方差告诉我们“围绕中心散得有多开”。
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 第 45 课                                                             */
/* ------------------------------------------------------------------ */

const SIGMA_A = Math.sqrt(0.4);
const SIGMA_B = Math.sqrt(10);

function SigmaCurves() {
  const [sigma, setSigma] = useState(1.5);
  const data = useMemo(
    () =>
      Array.from({ length: 241 }, (_, i) => {
        const x = 88 + (i * 24) / 240;
        return {
          x,
          a: normalPdf(x, 100, SIGMA_A),
          b: normalPdf(x, 100, SIGMA_B),
          c: normalPdf(x, 100, sigma),
        };
      }),
    [sigma],
  );
  return (
    <div className="space-y-3">
      <SliderField label="你自己的标准差 σ（灰色曲线）" value={sigma} min={0.3} max={5} step={0.1} format={(v) => `${v.toFixed(1)} mm`} onChange={setSigma} />
      <div role="img" aria-label="不同标准差的钟形曲线" className="w-full">
        <ResponsiveContainer width="100%" height={270} initialDimension={{ width: 640, height: 270 }}>
          <LineChart data={data} margin={{ top: 14, right: 16, bottom: 24, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis type="number" dataKey="x" domain={[88, 112]} ticks={[88, 92, 96, 100, 104, 108, 112]} tick={{ fontSize: 11, fill: "#475569" }} label={{ value: "产品长度（mm）", position: "insideBottom", offset: -14, fontSize: 12, fill: "#64748B" }} />
            <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={44} tickFormatter={(v: number) => fmt(v, 1)} label={{ value: "密度", angle: -90, position: "insideLeft", offset: 14, fontSize: 12, fill: "#64748B" }} />
            <Tooltip formatter={(value, name) => [fmt(Number(value), 4), String(name)]} labelFormatter={(l) => `x = ${fmt(Number(l), 2)} mm`} />
            <Legend verticalAlign="top" height={26} />
            <ReferenceLine x={100} stroke="#16A34A" strokeDasharray="5 4" />
            <Line type="monotone" dataKey="a" name={`A：σ=${fmt(SIGMA_A, 3)}`} stroke="#2563EB" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="b" name={`B：σ=${fmt(SIGMA_B, 3)}`} stroke="#F97316" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="c" name={`自定义：σ=${fmt(sigma, 1)}`} stroke="#94A3B8" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm leading-7 text-[#475569]">
        三条曲线平均值都是 100 mm（绿色虚线）。标准差越小，曲线越高越窄，产品集中在 100 mm 附近；标准差越大，曲线越矮越宽，产品分散得更开。
        （这里用正态曲线来示意“集中”与“分散”，真实数据不一定是正态分布。）
      </p>
    </div>
  );
}

function SigmaBands() {
  const data = useMemo(
    () =>
      Array.from({ length: 161 }, (_, i) => {
        const z = -4 + i * 0.05;
        const az = Math.abs(z);
        const y = normalPdf(z, 0, 1);
        return {
          z: Math.round(z * 100) / 100,
          y,
          b1: az <= 1 + 1e-9 ? y : null,
          b2: az >= 1 - 1e-9 && az <= 2 + 1e-9 ? y : null,
          b3: az >= 2 - 1e-9 && az <= 3 + 1e-9 ? y : null,
        };
      }),
    [],
  );
  return (
    <div className="space-y-3">
      <div role="img" aria-label="正态分布的 1σ、2σ、3σ 区间" className="w-full">
        <ResponsiveContainer width="100%" height={270} initialDimension={{ width: 640, height: 270 }}>
          <AreaChart data={data} margin={{ top: 22, right: 16, bottom: 24, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis type="number" dataKey="z" domain={[-4, 4]} ticks={[-3, -2, -1, 0, 1, 2, 3]} tickFormatter={(v: number) => (v === 0 ? "μ" : `${v > 0 ? "+" : "−"}${Math.abs(v)}σ`)} tick={{ fontSize: 12, fill: "#475569" }} />
            <YAxis tick={{ fontSize: 11, fill: "#475569" }} width={44} tickFormatter={(v: number) => fmt(v, 1)} />
            <Tooltip formatter={(value) => [fmt(Number(value), 4), "密度"]} labelFormatter={(l) => `距离平均值 ${fmt(Number(l), 2)}σ`} />
            <Area type="monotone" dataKey="b3" name="1σ~3σ（含）" stroke="none" fill="#BFDBFE" fillOpacity={1} isAnimationActive={false} connectNulls={false} />
            <Area type="monotone" dataKey="b2" name="1σ~2σ" stroke="none" fill="#60A5FA" fillOpacity={1} isAnimationActive={false} connectNulls={false} />
            <Area type="monotone" dataKey="b1" name="±1σ 以内" stroke="none" fill="#2563EB" fillOpacity={1} isAnimationActive={false} connectNulls={false} />
            <Area type="monotone" dataKey="y" name="密度曲线" stroke="#1E3A8A" strokeWidth={2} fill="none" isAnimationActive={false} />
            {[-3, -2, -1, 1, 2, 3].map((z) => (
              <ReferenceLine key={z} x={z} stroke="#64748B" strokeDasharray="3 3" />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <ul className="grid gap-2 text-sm sm:grid-cols-3">
        <li className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
          <p className="font-semibold text-[#1D4ED8]">μ ± 1σ</p>
          <p className="text-[#1E3A8A]">约 68.27% 的数据</p>
        </li>
        <li className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
          <p className="font-semibold text-[#1D4ED8]">μ ± 2σ</p>
          <p className="text-[#1E3A8A]">约 95.45% 的数据</p>
        </li>
        <li className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
          <p className="font-semibold text-[#1D4ED8]">μ ± 3σ</p>
          <p className="text-[#1E3A8A]">约 99.73% 的数据</p>
        </li>
      </ul>
      <Notice tone="orange">这些比例只在数据近似服从正态分布（中间多、两头少、左右对称的钟形）时才成立，不是所有数据都适用。</Notice>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function renderFigure(id: Phase08FigureId) {
  switch (id) {
    case "profit-contrib":
      return <ProfitContrib />;
    case "profit-balance":
      return <ProfitBalance />;
    case "lottery-net":
      return <LotteryNet />;
    case "lottery-pmf":
      return <LotteryPmf />;
    case "riemann-slices":
      return <RiemannSlices />;
    case "uniform-midpoint":
      return <UniformMidpoint />;
    case "deviation-squares":
      return <DeviationSquares />;
    case "spread-compare":
      return <SpreadCompare />;
    case "sigma-curves":
      return <SigmaCurves />;
    case "sigma-bands":
      return <SigmaBands />;
    default:
      return null;
  }
}

interface Phase08FigureProps {
  figure: Phase08FigureData;
  index: number;
}

export function Phase08Figure({ figure, index }: Phase08FigureProps) {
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