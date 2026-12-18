"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Dice5, Play, RotateCcw, Square } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { drawNormalSample, repeatedSampleMeans } from "../utils/estimation";
import { createRng, randomSeed, type Rng } from "../utils/random";
import { fmt, histogram, mean, normalPdf, sampleStd, standardError } from "../utils/statistics";

const MU = 100;
const SIGMA = 2;
const SAMPLE_SIZES = [10, 30, 50, 100] as const;
const REPEATS = [100, 500, 1000, 5000] as const;
const FRAMES = 60;
const HIST_LO = 97.35;
const HIST_HI = 102.65;
const HIST_BINS = 53;

/** 第 74 课：抽样分布模拟器 */
export function SamplingDistributionLab() {
  const [n, setN] = useState<number>(10);
  const [repeats, setRepeats] = useState<number>(1000);
  const [means, setMeans] = useState<number[]>([]);
  const [lastSample, setLastSample] = useState<number[] | null>(null);
  const [running, setRunning] = useState(false);
  const [compareSeed, setCompareSeed] = useState<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const rngRef = useRef<Rng | null>(null);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  function getRng(): Rng {
    if (!rngRef.current) rngRef.current = createRng(randomSeed());
    return rngRef.current;
  }

  function stop() {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setRunning(false);
  }

  function reset(nextN = n) {
    stop();
    rngRef.current = createRng(randomSeed());
    setMeans([]);
    setLastSample(null);
    if (nextN !== n) setN(nextN);
  }

  function drawOnce() {
    const sample = drawNormalSample(MU, SIGMA, n, getRng());
    setLastSample(sample);
    setMeans((prev) => [...prev, mean(sample)]);
  }

  function run() {
    stop();
    const rng = getRng();
    const size = n;
    const target = repeats;
    const chunk = Math.max(1, Math.ceil(target / FRAMES));
    let done = 0;
    setRunning(true);
    const step = () => {
      const batch: number[] = [];
      let last: number[] = [];
      for (let k = 0; k < chunk && done < target; k += 1) {
        last = drawNormalSample(MU, SIGMA, size, rng);
        batch.push(mean(last));
        done += 1;
      }
      setMeans((prev) => prev.concat(batch));
      setLastSample(last);
      if (done < target) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        setRunning(false);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }

  const se = standardError(SIGMA, n);
  const count = means.length;
  const meanOfMeans = mean(means);
  const sdOfMeans = sampleStd(means);
  const lastMean = lastSample ? mean(lastSample) : Number.NaN;

  const histData = useMemo(() => {
    const bins = histogram(means, HIST_LO, HIST_HI, HIST_BINS);
    const width = (HIST_HI - HIST_LO) / HIST_BINS;
    return bins.map((b) => ({
      center: Number(fmt(b.center, 2)),
      count: b.count,
      theory: normalPdf(b.center, MU, se) * means.length * width,
    }));
  }, [means, se]);

  const compareData = useMemo(() => {
    const lo = 92;
    const hi = 108;
    const k = 80;
    const bins = histogram(means, lo, hi, k);
    return bins.map((b) => ({
      center: Number(fmt(b.center, 1)),
      empirical: means.length > 0 ? b.density : 0,
      population: normalPdf(b.center, MU, SIGMA),
      sampling: normalPdf(b.center, MU, se),
    }));
  }, [means, se]);

  const sizeComparison = useMemo(() => {
    if (compareSeed === null) return [];
    const rng = createRng(compareSeed);
    return SAMPLE_SIZES.map((size) => {
      const ms = repeatedSampleMeans(MU, SIGMA, size, 1000, rng);
      return { label: `n=${size}`, n: size, empiricalSd: sampleStd(ms), theorySe: standardError(SIGMA, size), min: Math.min(...ms), max: Math.max(...ms) };
    });
  }, [compareSeed]);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        总体：产品长度服从正态分布，总体均值 μ = {MU} mm，总体标准差 σ = {SIGMA} mm。每次实验从总体随机抽取 n 件、计算样本均值并保存；把成百上千个样本均值画成直方图，就是<strong>样本均值的抽样分布</strong>。
      </Notice>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-24 text-xs font-medium text-[#64748B]">样本数量 n</span>
          {SAMPLE_SIZES.map((size) => (
            <Chip key={size} active={n === size} onClick={() => reset(size)}>
              {size} 件
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-24 text-xs font-medium text-[#64748B]">重复抽样次数</span>
          {REPEATS.map((r) => (
            <Chip key={r} active={repeats === r} onClick={() => setRepeats(r)}>
              {r} 次
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {running ? (
            <ActionButton variant="primary" onClick={stop}>
              <Square className="h-4 w-4" />
              暂停
            </ActionButton>
          ) : (
            <ActionButton variant="primary" onClick={run}>
              <Play className="h-4 w-4" />
              开始模拟（再抽 {repeats} 次）
            </ActionButton>
          )}
          <ActionButton onClick={drawOnce} disabled={running}>
            <Dice5 className="h-4 w-4" />
            只抽一次
          </ActionButton>
          <ActionButton onClick={() => reset()}>
            <RotateCcw className="h-4 w-4" />
            清空重来
          </ActionButton>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="总体均值 μ" value={`${MU} mm`} tone="green" hint={`总体标准差 σ = ${SIGMA} mm`} />
        <StatCard label="最近一次的样本均值 x̄" value={lastSample ? `${fmt(lastMean, 3)} mm` : "—"} tone="blue" />
        <StatCard label="抽样次数" value={count.toLocaleString()} hint={`每次抽 ${n} 件`} />
        <StatCard label="样本均值的平均值" value={count > 0 ? `${fmt(meanOfMeans, 4)} mm` : "—"} tone="blue" hint="应接近总体均值 μ" />
        <StatCard
          label="样本均值的标准差（实测）"
          value={count >= 2 ? `${fmt(sdOfMeans, 4)} mm` : "—"}
          tone="blue"
          hint={`理论标准误 SE = σ/√n = ${SIGMA}/√${n} = ${fmt(se, 4)}`}
        />
        <StatCard label="理论标准误 SE" value={`${fmt(se, 4)} mm`} tone="green" />
      </div>

      {lastSample ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#475569]">
          <p className="mb-1 font-semibold text-[#0F172A]">最近一次抽到的 {lastSample.length} 件产品长度（mm）</p>
          <p className="break-words tabular-nums leading-6">
            {lastSample
              .slice(0, 30)
              .map((v) => fmt(v, 2))
              .join("、")}
            {lastSample.length > 30 ? " …" : ""}
            <span className="ml-2 font-semibold text-[#2563EB]">→ 平均 {fmt(lastMean, 3)}</span>
          </p>
        </div>
      ) : null}

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">
          样本均值的抽样分布直方图（n = {n}，已抽 {count} 次）
        </p>
        <p className="mb-2 text-xs text-[#64748B]">横轴范围固定，便于比较不同 n 的宽窄；橙色曲线为理论正态 N(μ, σ²/n)。</p>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={histData} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} interval={7} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#64748B" }} />
              <Tooltip formatter={(v) => fmt(Number(v), 1)} />
              <Legend />
              <ReferenceLine x={100} stroke="#16A34A" strokeDasharray="4 4" />
              <Bar dataKey="count" name="样本均值频数" fill="#93C5FD" isAnimationActive={false} />
              {count > 0 ? (
                <Line type="monotone" dataKey="theory" name="理论曲线" stroke="#F97316" dot={false} strokeWidth={2} isAnimationActive={false} />
              ) : null}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">总体数据的分布 vs 样本均值的抽样分布（概率密度）</p>
        <p className="mb-2 text-xs text-[#64748B]">灰线：单件产品长度的分布（宽）；蓝柱：模拟得到的样本均值分布；橙线：理论抽样分布（窄）。二者不是同一个分布。</p>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={compareData} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} interval={9} />
              <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
              <Tooltip formatter={(v) => fmt(Number(v), 3)} />
              <Legend />
              <Bar dataKey="empirical" name="样本均值（模拟）" fill="#93C5FD" isAnimationActive={false} />
              <Line type="monotone" dataKey="population" name="总体分布 N(100, 2²)" stroke="#64748B" dot={false} strokeWidth={2} isAnimationActive={false} />
              <Line type="monotone" dataKey="sampling" name={`抽样分布 N(100, ${fmt(se, 3)}²)`} stroke="#F97316" dot={false} strokeWidth={2} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">理解样本量的影响：四种 n 各重复抽样 1000 次</p>
            <p className="text-xs text-[#64748B]">比较实测的样本均值标准差与理论标准误 SE = σ/√n。</p>
          </div>
          <ActionButton variant="primary" onClick={() => setCompareSeed(randomSeed())}>
            <BarChart3 className="h-4 w-4" />
            {compareSeed === null ? "运行样本量对比" : "重新对比"}
          </ActionButton>
        </div>
        {sizeComparison.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[360px] text-left text-sm tabular-nums">
                <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">n</th>
                    <th className="px-3 py-2">理论 SE</th>
                    <th className="px-3 py-2">实测标准差</th>
                    <th className="px-3 py-2">样本均值范围</th>
                  </tr>
                </thead>
                <tbody>
                  {sizeComparison.map((row) => (
                    <tr key={row.n} className="border-t border-[#F1F5F9]">
                      <td className="px-3 py-2 font-semibold text-[#2563EB]">{row.n}</td>
                      <td className="px-3 py-2">{fmt(row.theorySe, 4)}</td>
                      <td className="px-3 py-2">{fmt(row.empiricalSd, 4)}</td>
                      <td className="px-3 py-2">
                        {fmt(row.min, 2)} ～ {fmt(row.max, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sizeComparison} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
                  <Tooltip formatter={(v) => fmt(Number(v), 4)} />
                  <Legend />
                  <Bar dataKey="theorySe" name="理论 SE" fill="#BFDBFE" isAnimationActive={false} />
                  <Bar dataKey="empiricalSd" name="实测标准差" fill="#2563EB" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-[#CBD5E1] px-4 py-6 text-center text-sm text-[#64748B]">点击「运行样本量对比」查看结果</p>
        )}
      </div>
    </div>
  );
}
