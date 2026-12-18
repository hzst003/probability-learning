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
  type PopulationKind,
  randomSeed,
  repeatedMeans,
  standardError,
  summarizeMeans,
} from "../utils/statistics";

const DEFAULT_NS = [10, 30, 100, 1000] as const;
const MU = 100;
const SIGMA = 2;

/** 第 67 课：样本量对比实验室 */
export function SampleSizeLab() {
  const [kind, setKind] = useState<PopulationKind>("skewed");
  const [repeats, setRepeats] = useState(500);
  const [seed, setSeed] = useState(67001);
  const [customNs, setCustomNs] = useState<number[]>([...DEFAULT_NS]);

  const groups = useMemo(() => {
    const rng = createRng(seed);
    return customNs.map((n) => {
      const means = repeatedMeans(kind, n, repeats, MU, SIGMA, rng);
      const stats = summarizeMeans(means);
      const se = standardError(SIGMA, n);
      const spread = Math.max(0.15, 4 * se);
      const hist = histogram(means, MU - spread, MU + spread, 18).map((b) => ({
        center: b.center,
        count: b.count,
        n,
      }));
      return { n, means, stats, se, hist };
    });
  }, [kind, repeats, seed, customNs]);

  const seCurve = useMemo(() => {
    const xs = [5, 10, 20, 30, 50, 100, 200, 500, 1000, 2000];
    return xs.map((n) => ({ n, se: standardError(SIGMA, n) }));
  }, []);

  function setNAt(index: number, value: number) {
    setCustomNs((prev) => {
      const next = [...prev];
      next[index] = Math.max(2, Math.min(2000, Math.round(value)));
      return next;
    });
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        四组使用同一总体（μ={MU} mm，σ={SIGMA} mm），只改样本量 n。观察：n 越大，样本均值直方图越窄，经验标准差越接近理论标准误 σ/√n。
      </Notice>

      <div className="flex flex-wrap gap-2">
        <span className="self-center text-xs text-[#64748B]">总体：</span>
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
        <span className="self-center text-xs text-[#64748B]">重复次数：</span>
        {([100, 500, 1000] as const).map((r) => (
          <Chip key={r} active={repeats === r} onClick={() => setRepeats(r)}>
            {r} 次
          </Chip>
        ))}
        <ActionButton
          variant="primary"
          onClick={() => setSeed(randomSeed())}
        >
          <Sparkles className="h-4 w-4" />
          重新模拟
        </ActionButton>
        <ActionButton
          onClick={() => {
            setCustomNs([...DEFAULT_NS]);
            setRepeats(500);
            setSeed(67001);
            setKind("skewed");
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复
        </ActionButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {customNs.map((n, i) => (
          <label key={i} className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm text-[#334155]">
            第 {i + 1} 组 n
            <input
              type="range"
              min={5}
              max={1000}
              value={n}
              onChange={(e) => setNAt(i, Number(e.target.value))}
              className="mt-1 w-full"
            />
            <span className="font-semibold tabular-nums text-[#2563EB]">{n}</span>
          </label>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {groups.map((g) => (
          <div key={g.n} className="space-y-2">
            <StatCard label={`n=${g.n} 均值的平均`} value={`${fmt(g.stats.meanOfMeans, 3)}`} tone="green" />
            <StatCard
              label={`n=${g.n} 经验标准差`}
              value={fmt(g.stats.stdOfMeans, 4)}
              hint={`理论 SE=${fmt(g.se, 4)}`}
              tone="blue"
            />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map((g) => (
          <div key={`hist-${g.n}`} className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">样本均值直方图（n={g.n}，重复 {repeats}）</p>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={g.hist} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 2)} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                  <Tooltip />
                  <ReferenceLine x={MU} stroke="#64748B" strokeDasharray="4 4" />
                  <Bar dataKey="count" name="频数" fill="#93C5FD" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">样本量与标准误关系</p>
        <p className="mb-2 text-xs text-[#64748B]">理论曲线 SE=σ/√n（σ={SIGMA}）；圆点为四组经验标准差</p>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={seCurve.map((row) => {
                const hit = groups.find((g) => g.n === row.n);
                return { ...row, emp: hit ? hit.stats.stdOfMeans : undefined };
              }).concat(
                groups
                  .filter((g) => !seCurve.some((r) => r.n === g.n))
                  .map((g) => ({ n: g.n, se: g.se, emp: g.stats.stdOfMeans })),
              )}
              margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                dataKey="n"
                domain={[0, 2000]}
                tick={{ fontSize: 11, fill: "#64748B" }}
                label={{ value: "n", position: "insideBottomRight", offset: -4 }}
              />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="se" name="理论 SE" stroke="#2563EB" dot={false} strokeWidth={2} connectNulls isAnimationActive={false} />
              <Line type="monotone" dataKey="emp" name="经验标准差" stroke="#F97316" strokeWidth={0} dot={{ r: 5, fill: "#F97316" }} connectNulls={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
