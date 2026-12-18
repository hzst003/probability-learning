"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RotateCcw, Sparkles } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import {
  chebyshevBound,
  createRng,
  fmt,
  fmtPct,
  histogram,
  mean,
  randomSeed,
  sampleFromDist,
  type DistKind,
} from "../utils/statistics";

/** 第 63 课：切比雪夫不等式实验室 */
export function ChebyshevLab() {
  const [mu, setMu] = useState(100);
  const [sigma, setSigma] = useState(2);
  const [a, setA] = useState(4);
  const [n, setN] = useState(2000);
  const [kind, setKind] = useState<DistKind>("normal");
  const [seed, setSeed] = useState(63001);

  const samples = useMemo(() => {
    const rng = createRng(seed);
    return sampleFromDist(kind, n, mu, sigma, rng);
  }, [kind, n, mu, sigma, seed]);

  const sampleMean = mean(samples);
  const bound = chebyshevBound(sigma, a);
  const exceedCount = samples.filter((x) => Math.abs(x - mu) >= a).length;
  const empirical = n > 0 ? exceedCount / n : 0;

  const hist = useMemo(() => {
    const lo = mu - 4 * sigma;
    const hi = mu + 4 * sigma;
    return histogram(samples, lo, hi, 24).map((b) => ({
      ...b,
      outside: b.center <= mu - a || b.center >= mu + a,
    }));
  }, [samples, mu, sigma, a]);

  const compareData = [
    { name: "实际模拟比例", value: empirical },
    { name: "切比雪夫上界", value: bound },
  ];

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["normal", "正态分布"],
            ["uniform", "均匀分布"],
            ["twoPoint", "两点分布"],
          ] as const
        ).map(([id, label]) => (
          <Chip key={id} active={kind === id} onClick={() => setKind(id)}>
            {label}
          </Chip>
        ))}
        <ActionButton variant="primary" onClick={() => setSeed(randomSeed())}>
          <Sparkles className="h-4 w-4" />
          重新抽样
        </ActionButton>
        <ActionButton
          onClick={() => {
            setMu(100);
            setSigma(2);
            setA(4);
            setN(2000);
            setKind("normal");
            setSeed(63001);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复默认
        </ActionButton>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-xs text-[#475569]">
          平均值 μ（{fmt(mu, 1)} mm）
          <input type="range" min={80} max={120} step={0.5} value={mu} onChange={(e) => setMu(Number(e.target.value))} className="mt-1 w-full" />
        </label>
        <label className="block text-xs text-[#475569]">
          标准差 σ（{fmt(sigma, 2)} mm）
          <input type="range" min={0.5} max={8} step={0.1} value={sigma} onChange={(e) => setSigma(Number(e.target.value))} className="mt-1 w-full" />
        </label>
        <label className="block text-xs text-[#475569]">
          偏离距离 a（{fmt(a, 2)} mm）
          <input type="range" min={0.5} max={12} step={0.1} value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full" />
        </label>
        <label className="block text-xs text-[#475569]">
          样本数量 n（{n}）
          <input type="range" min={200} max={8000} step={100} value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-1 w-full" />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="样本均值" value={`${fmt(sampleMean, 3)} mm`} tone="blue" />
        <StatCard label="实际偏离比例" value={fmtPct(empirical, 2)} hint={`${exceedCount} / ${n}`} tone="orange" />
        <StatCard label="切比雪夫上界 σ²/a²" value={fmtPct(bound, 2)} tone="slate" />
        <StatCard
          label="上界 − 实际"
          value={fmtPct(Math.max(0, bound - empirical), 2)}
          tone="green"
          hint="上界通常高于实际概率"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-2 text-sm font-semibold text-[#0F172A]">数据分布直方图</p>
          <p className="mb-2 text-xs text-[#64748B]">横轴：长度（mm）；纵轴：频数。虚线为 μ±a 边界，中线为 μ。</p>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hist} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 0)} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} label={{ value: "频数", angle: -90, position: "insideLeft", style: { fill: "#64748B", fontSize: 11 } }} />
                <Tooltip labelFormatter={(v) => `${fmt(Number(v), 2)} mm`} />
                <ReferenceLine x={mu} stroke="#2563EB" strokeWidth={2} />
                <ReferenceLine x={mu - a} stroke="#DC2626" strokeDasharray="4 4" />
                <ReferenceLine x={mu + a} stroke="#DC2626" strokeDasharray="4 4" />
                <Bar dataKey="count" name="频数" isAnimationActive={false}>
                  {hist.map((b, i) => (
                    <Cell key={i} fill={b.outside ? "#FCA5A5" : "#93C5FD"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-2 text-sm font-semibold text-[#0F172A]">实际比例 vs 切比雪夫上界</p>
          <p className="mb-2 text-xs text-[#64748B]">纵轴：概率（0–1）。切比雪夫给出的是上界，不是精确概率。</p>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip formatter={(v) => (v === undefined ? "—" : fmtPct(Number(v), 2))} />
                <Bar dataKey="value" name="概率" isAnimationActive={false}>
                  <Cell fill="#F97316" />
                  <Cell fill="#64748B" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <Notice tone="orange">
        切比雪夫不等式不要求正态分布：对均匀、两点分布同样成立。默认案例 σ=2、a=4 时上界为 0.25；正态下实际偏离概率通常远小于此上界。
      </Notice>
    </div>
  );
}
