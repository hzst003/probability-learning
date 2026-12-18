"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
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
import { normalCdf } from "../../phase07/utils/normal";
import {
  createRng,
  fmt,
  fmtPct,
  histogram,
  overlayNormalCurve,
  type PopulationKind,
  randomSeed,
  referencePopulation,
  repeatedMeans,
  sampleFromPopulation,
  standardError,
  summarizeMeans,
} from "../utils/statistics";

const NS = [10, 30, 100, 500, 1000] as const;

/** 第 70 课：概率收敛综合实验室 */
export function ProbabilityConvergenceLab() {
  const [kind, setKind] = useState<PopulationKind>("skewed");
  const [mu, setMu] = useState(100);
  const [sigma, setSigma] = useState(2);
  const [batchN, setBatchN] = useState(30);
  const [repeats, setRepeats] = useState(500);
  const [passLo, setPassLo] = useState(97);
  const [passHi, setPassHi] = useState(103);
  const [seed, setSeed] = useState(70001);

  // A: LLN path
  const llnPath = useMemo(() => {
    const rng = createRng(seed + 1);
    const maxN = 2000;
    const points: { n: number; mean: number }[] = [];
    let sum = 0;
    for (let i = 1; i <= maxN; i += 1) {
      sum += sampleFromPopulation(kind, mu, sigma, rng);
      if (i <= 80 || i % Math.ceil(maxN / 120) === 0 || i === maxN) {
        points.push({ n: i, mean: sum / i });
      }
    }
    return points;
  }, [kind, mu, sigma, seed]);

  const llnLast = llnPath[llnPath.length - 1];

  // B: CLT
  const means = useMemo(
    () => repeatedMeans(kind, batchN, repeats, mu, sigma, createRng(seed + 2)),
    [kind, batchN, repeats, mu, sigma, seed],
  );
  const se = standardError(sigma, batchN);
  const meanStats = summarizeMeans(means);
  const popHist = useMemo(() => {
    const ref = referencePopulation(kind, mu, sigma, 1500, seed + 3);
    return histogram(ref, mu - 5 * sigma, mu + 5 * sigma, 22);
  }, [kind, mu, sigma, seed]);
  const meanChart = useMemo(() => {
    const spread = Math.max(0.2, 4 * se);
    const bins = histogram(means, mu - spread, mu + spread, 20);
    return overlayNormalCurve(bins, mu, se, means.length);
  }, [means, mu, se]);

  // C: Monte Carlo pass rate
  const mc = useMemo(() => {
    const rng = createRng(seed + 4);
    const N = 5000;
    let hits = 0;
    for (let i = 0; i < N; i += 1) {
      const x = sampleFromPopulation(kind, mu, sigma, rng);
      if (x >= passLo && x <= passHi) hits += 1;
    }
    const estimate = hits / N;
    // 理论：仅当总体为正态时可精确算
    const theory =
      kind === "normal"
        ? normalCdf(passHi, mu, sigma) - normalCdf(passLo, mu, sigma)
        : null;
    return {
      n: N,
      hits,
      estimate,
      theory,
      error: theory === null ? null : Math.abs(estimate - theory),
      se: Math.sqrt((estimate * (1 - estimate)) / N),
    };
  }, [kind, mu, sigma, passLo, passHi, seed]);

  // D: sample size compare
  const sizeGroups = useMemo(() => {
    const rng = createRng(seed + 5);
    return NS.map((n) => {
      const m = repeatedMeans(kind, n, 400, mu, sigma, rng);
      const stats = summarizeMeans(m);
      return { n, empStd: stats.stdOfMeans, se: standardError(sigma, n), mean: stats.meanOfMeans };
    });
  }, [kind, mu, sigma, seed]);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        综合实验把大数定律、中心极限定理、蒙特卡洛与样本量效应放在同一总体下对照。单个结果仍不确定；大量重复才出现统计规律。
      </Notice>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["skewed", "右偏"],
            ["uniform", "均匀"],
            ["normal", "正态"],
            ["bimodal", "双峰"],
          ] as const
        ).map(([k, label]) => (
          <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
            {label}
          </Chip>
        ))}
        <ActionButton variant="primary" onClick={() => setSeed(randomSeed())}>
          <Sparkles className="h-4 w-4" />
          重新随机
        </ActionButton>
        <ActionButton
          onClick={() => {
            setKind("skewed");
            setMu(100);
            setSigma(2);
            setBatchN(30);
            setRepeats(500);
            setPassLo(97);
            setPassHi(103);
            setSeed(70001);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复默认
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm text-[#334155]">
          总体均值 μ
          <input type="range" min={90} max={110} step={0.5} value={mu} onChange={(e) => setMu(Number(e.target.value))} className="mt-1 w-full" />
          <span className="tabular-nums text-[#2563EB]">{mu}</span>
        </label>
        <label className="text-sm text-[#334155]">
          总体标准差 σ
          <input type="range" min={0.5} max={5} step={0.1} value={sigma} onChange={(e) => setSigma(Number(e.target.value))} className="mt-1 w-full" />
          <span className="tabular-nums text-[#2563EB]">{sigma}</span>
        </label>
        <label className="text-sm text-[#334155]">
          CLT 每批 n
          <input type="range" min={5} max={200} value={batchN} onChange={(e) => setBatchN(Number(e.target.value))} className="mt-1 w-full" />
          <span className="tabular-nums text-[#2563EB]">{batchN}</span>
        </label>
        <label className="text-sm text-[#334155]">
          CLT 重复次数
          <input type="range" min={100} max={2000} step={100} value={repeats} onChange={(e) => setRepeats(Number(e.target.value))} className="mt-1 w-full" />
          <span className="tabular-nums text-[#2563EB]">{repeats}</span>
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-[#334155]">
          合格下限
          <input type="range" min={90} max={100} step={0.5} value={passLo} onChange={(e) => setPassLo(Number(e.target.value))} className="mt-1 w-full" />
          <span className="tabular-nums text-[#2563EB]">{passLo}</span>
        </label>
        <label className="text-sm text-[#334155]">
          合格上限
          <input type="range" min={100} max={110} step={0.5} value={passHi} onChange={(e) => setPassHi(Number(e.target.value))} className="mt-1 w-full" />
          <span className="tabular-nums text-[#2563EB]">{passHi}</span>
        </label>
      </div>

      {/* A */}
      <section className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">综合实验 A：大数定律</h3>
        <div className="grid gap-3 sm:grid-cols-4">
          <StatCard label="实验次数" value={llnLast?.n ?? 0} tone="slate" />
          <StatCard label="当前平均值" value={llnLast ? fmt(llnLast.mean, 3) : "—"} tone="green" />
          <StatCard label="理论平均值 μ" value={fmt(mu, 2)} tone="blue" />
          <StatCard label="|当前−理论|" value={llnLast ? fmt(Math.abs(llnLast.mean - mu), 4) : "—"} tone="orange" />
        </div>
        <div className="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={llnPath} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
              <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "#64748B" }} />
              <Tooltip />
              <ReferenceLine y={mu} stroke="#94A3B8" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="mean" name="累计平均" stroke="#2563EB" dot={false} strokeWidth={2} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* B */}
      <section className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">综合实验 B：中心极限定理</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="理论 SE" value={fmt(se, 4)} tone="blue" />
          <StatCard label="均值的平均" value={fmt(meanStats.meanOfMeans, 3)} tone="green" />
          <StatCard label="均值的标准差" value={fmt(meanStats.stdOfMeans, 4)} tone="green" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-[240px]">
            <p className="mb-1 text-xs text-[#64748B]">原始产品分布</p>
            <ResponsiveContainer width="100%" height="90%">
              <ComposedChart data={popHist}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 0)} />
                <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
                <Bar dataKey="count" fill="#93C5FD" isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="h-[240px]">
            <p className="mb-1 text-xs text-[#64748B]">样本均值分布 + 理论正态</p>
            <ResponsiveContainer width="100%" height="90%">
              <ComposedChart data={meanChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 2)} />
                <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
                <Legend />
                <Bar dataKey="count" name="频数" fill="#86EFAC" isAnimationActive={false} />
                <Line type="monotone" dataKey="theory" name="理论正态" stroke="#F97316" dot={false} strokeWidth={2} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* C */}
      <section className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">综合实验 C：蒙特卡洛合格率</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="模拟次数" value={mc.n} tone="slate" />
          <StatCard label="合格次数" value={mc.hits} tone="slate" />
          <StatCard label="模拟概率" value={fmtPct(mc.estimate, 3)} tone="green" />
          <StatCard
            label="理论概率"
            value={mc.theory === null ? "（非正态总体，仅模拟）" : fmtPct(mc.theory, 3)}
            tone="blue"
          />
          <StatCard
            label="估计误差 / SE"
            value={mc.error === null ? `SE≈${fmt(mc.se, 4)}` : `${fmt(mc.error, 4)} / ${fmt(mc.se, 4)}`}
            tone="orange"
          />
        </div>
      </section>

      {/* D */}
      <section className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">综合实验 D：样本量影响（各重复 400 次）</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[#64748B]">
              <tr>
                <th className="px-2 py-1">n</th>
                <th className="px-2 py-1">均值的平均</th>
                <th className="px-2 py-1">经验标准差</th>
                <th className="px-2 py-1">理论 SE</th>
              </tr>
            </thead>
            <tbody>
              {sizeGroups.map((g) => (
                <tr key={g.n} className="border-t border-[#F1F5F9]">
                  <td className="px-2 py-2 tabular-nums">{g.n}</td>
                  <td className="px-2 py-2 tabular-nums">{fmt(g.mean, 3)}</td>
                  <td className="px-2 py-2 tabular-nums">{fmt(g.empStd, 4)}</td>
                  <td className="px-2 py-2 tabular-nums">{fmt(g.se, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sizeGroups} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="n" tick={{ fontSize: 11, fill: "#64748B" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="se" name="理论 SE" stroke="#2563EB" strokeWidth={2} isAnimationActive={false} />
              <Line type="monotone" dataKey="empStd" name="经验标准差" stroke="#F97316" strokeWidth={2} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      </div>
  );
}
