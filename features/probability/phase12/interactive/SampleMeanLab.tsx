"use client";

import { useMemo, useState } from "react";
import {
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
import { RotateCcw, Sparkles } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import {
  createRng,
  fmt,
  histogram,
  mean,
  populationStd,
  randomSeed,
  repeatedSampleMeans,
  sampleNormal,
  sampleStd,
  sampleVariance,
  standardError,
} from "../utils/statistics";

const MU = 100;
const SIGMA = 2;
const SIZE_OPTIONS = [10, 30, 50, 100, 500, 1000] as const;

/** 第 65 课：产品抽样与样本均值实验室 */
export function SampleMeanLab() {
  const [n, setN] = useState(100);
  const [seed, setSeed] = useState(65001);
  const [historySeed, setHistorySeed] = useState(65111);
  const [drawCount, setDrawCount] = useState(0);

  const sample = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: n }, () => sampleNormal(MU, SIGMA, rng));
  }, [n, seed]);

  const xbar = mean(sample);
  const svar = sampleVariance(sample);
  const sstd = sampleStd(sample);
  const err = Math.abs(xbar - MU);
  const se = standardError(SIGMA, n);

  const hist = useMemo(() => {
    const lo = MU - 4 * SIGMA;
    const hi = MU + 4 * SIGMA;
    return histogram(sample, lo, hi, 18);
  }, [sample]);

  const meanHistory = useMemo(() => {
    const rng = createRng(historySeed);
    const points: { k: number; mean: number }[] = [];
    for (let k = 1; k <= 40; k += 1) {
      let sum = 0;
      for (let i = 0; i < n; i += 1) sum += sampleNormal(MU, SIGMA, rng);
      points.push({ k, mean: sum / n });
    }
    return points;
  }, [n, historySeed]);

  const meanDist = useMemo(() => {
    const means = repeatedSampleMeans(n, 400, MU, SIGMA, historySeed + 17);
    const spread = Math.max(0.15, 4 * standardError(SIGMA, n));
    return histogram(means, MU - spread, MU + spread, 20).map((b) => ({
      center: b.center,
      count: b.count,
    }));
  }, [n, historySeed]);

  const seCurve = SIZE_OPTIONS.map((nn) => ({
    n: nn,
    se: standardError(SIGMA, nn),
  }));

  const compareBars = [
    { name: "总体均值 μ", value: MU },
    { name: "样本均值 X̄", value: xbar },
  ];

  function draw(size: number) {
    setN(size);
    setSeed(randomSeed());
    setDrawCount((c) => c + 1);
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        <span className="self-center text-xs text-[#64748B]">抽取样本量：</span>
        {([10, 100, 1000] as const).map((size) => (
          <Chip key={size} active={n === size && drawCount > 0} onClick={() => draw(size)}>
            抽取 {size} 件
          </Chip>
        ))}
        {SIZE_OPTIONS.map((size) => (
          <Chip key={`opt-${size}`} active={n === size} onClick={() => setN(size)}>
            n={size}
          </Chip>
        ))}
        <ActionButton
          variant="primary"
          onClick={() => {
            setSeed(randomSeed());
            setHistorySeed(randomSeed());
            setDrawCount((c) => c + 1);
          }}
        >
          <Sparkles className="h-4 w-4" />
          重新抽样
        </ActionButton>
        <ActionButton
          onClick={() => {
            setN(100);
            setSeed(65001);
            setHistorySeed(65111);
            setDrawCount(0);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="样本容量 n" value={n} tone="blue" />
        <StatCard label="样本均值 X̄" value={`${fmt(xbar, 3)} mm`} tone="green" />
        <StatCard label="样本方差 s²" value={fmt(svar, 4)} tone="slate" />
        <StatCard label="样本标准差 s" value={`${fmt(sstd, 3)} mm`} tone="slate" />
        <StatCard label="总体真实均值 μ" value={`${MU} mm`} tone="blue" />
        <StatCard label="|X̄ − μ|" value={`${fmt(err, 3)} mm`} hint={`理论 SE≈${fmt(se, 3)} mm`} tone={err < se ? "green" : "orange"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">A. 产品尺寸分布直方图</p>
          <p className="mb-2 text-xs text-[#64748B]">横轴：长度（mm）；纵轴：频数</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hist} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 0)} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip />
                <ReferenceLine x={MU} stroke="#64748B" strokeDasharray="4 4" />
                <ReferenceLine x={xbar} stroke="#2563EB" strokeWidth={2} />
                <Bar dataKey="count" name="频数" fill="#93C5FD" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">B. 重复抽样的样本均值变化</p>
          <p className="mb-2 text-xs text-[#64748B]">横轴：第 k 次抽样；纵轴：样本均值（mm）</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={meanHistory} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="k" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip formatter={(v) => (v === undefined ? "—" : `${fmt(Number(v), 3)} mm`)} />
                <ReferenceLine y={MU} stroke="#94A3B8" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="mean" name="样本均值" stroke="#2563EB" dot={false} strokeWidth={2} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">C. 样本均值的抽样分布（400 次重复）</p>
          <p className="mb-2 text-xs text-[#64748B]">横轴：X̄（mm）；纵轴：频数。n 越大，分布越集中。</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={meanDist} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 2)} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip />
                <ReferenceLine x={MU} stroke="#64748B" strokeDasharray="4 4" />
                <Bar dataKey="count" name="频数" fill="#86EFAC" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            当前抽样分布经验标准差 ≈ {fmt(populationStd(meanHistory.map((p) => p.mean)), 3)} mm（理论 SE={fmt(se, 3)}）
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">D. 总体均值与样本均值对比 · E. 标准误随 n</p>
          <div className="grid h-[240px] gap-2 sm:grid-cols-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareBars} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748B" }} />
                <YAxis domain={[MU - 1, MU + 1]} tick={{ fontSize: 10, fill: "#64748B" }} />
                <Tooltip formatter={(v) => (v === undefined ? "—" : `${fmt(Number(v), 3)} mm`)} />
                <Bar dataKey="value" fill="#2563EB" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={seCurve} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="n" tick={{ fontSize: 10, fill: "#64748B" }} scale="log" type="number" domain={[10, 1000]} />
                <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
                <Tooltip formatter={(v) => (v === undefined ? "—" : `${fmt(Number(v), 3)} mm`)} />
                <Legend />
                <Line type="monotone" dataKey="se" name="SE=σ/√n" stroke="#EA580C" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <Notice>
        在独立同分布且方差有限时，E(X̄)=μ，Var(X̄)=σ²/n。增大 n 不会改变无偏性，但会缩小标准误，使样本均值更稳定地靠近总体均值。
      </Notice>
    </div>
  );
}
