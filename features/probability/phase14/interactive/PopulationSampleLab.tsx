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
import { Factory, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { ProductGridCanvas } from "../components/ProductGridCanvas";
import { createRng, randomSeed, sampleIndices } from "../utils/random";
import { generateLengths, pick } from "../utils/sampling";
import { fmt, fmtPct, histogram, mean, populationStd, sampleStd } from "../utils/statistics";

const POP_SIZES = [100, 1000, 10000] as const;
const SAMPLE_SIZES = [10, 30, 50, 100, 500] as const;
const COMPARE_SIZES = [10, 100, 500] as const;
const COMPARE_REPS = 300;
const MU = 100;
const SIGMA = 2;
const SELECTED = "#2563EB";
const UNSELECTED = "#CBD5E1";

interface HistoryRow {
  round: number;
  N: number;
  n: number;
  mean: number;
  error: number;
}

interface CompareRow {
  n: number;
  minMean: number;
  maxMean: number;
  sd: number;
  meanAbsError: number;
  maxAbsError: number;
}

/** 第 71 课：生产线总体与样本模拟器 */
export function PopulationSampleLab() {
  const [popSize, setPopSize] = useState<number>(10000);
  const [sampleSize, setSampleSize] = useState<number>(100);
  const [popSeed, setPopSeed] = useState(71001);
  const [sampleSeed, setSampleSeed] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [compareSeed, setCompareSeed] = useState<number | null>(null);

  const population = useMemo(() => generateLengths(popSize, MU, SIGMA, popSeed), [popSize, popSeed]);
  const trueMean = useMemo(() => mean(population), [population]);
  const trueStd = useMemo(() => populationStd(population), [population]);
  const n = Math.min(sampleSize, popSize);

  const indices = useMemo(
    () => (sampleSeed === null ? [] : sampleIndices(popSize, n, createRng(sampleSeed))),
    [sampleSeed, popSize, n],
  );
  const sample = useMemo(() => pick(population, indices), [population, indices]);
  const sampleMean = mean(sample);

  const colors = useMemo(() => {
    const arr = new Array<string>(popSize).fill(UNSELECTED);
    for (const i of indices) arr[i] = SELECTED;
    return arr;
  }, [popSize, indices]);

  const distData = useMemo(() => {
    const popHist = histogram(population, 93, 107, 14);
    const sampleHist = histogram(sample, 93, 107, 14);
    return popHist.map((b, i) => ({
      center: fmt(b.center, 1),
      population: b.count / Math.max(1, population.length),
      sample: sample.length > 0 ? sampleHist[i].count / sample.length : 0,
    }));
  }, [population, sample]);

  const compareRows = useMemo<CompareRow[]>(() => {
    if (compareSeed === null) return [];
    const rng = createRng(compareSeed);
    return COMPARE_SIZES.filter((size) => size <= popSize).map((size) => {
      const means: number[] = [];
      for (let r = 0; r < COMPARE_REPS; r += 1) {
        means.push(mean(pick(population, sampleIndices(popSize, size, rng))));
      }
      const errors = means.map((m) => Math.abs(m - trueMean));
      return {
        n: size,
        minMean: Math.min(...means),
        maxMean: Math.max(...means),
        sd: sampleStd(means),
        meanAbsError: mean(errors),
        maxAbsError: Math.max(...errors),
      };
    });
  }, [compareSeed, population, popSize, trueMean]);

  function draw() {
    const seed = randomSeed();
    const drawn = pick(population, sampleIndices(popSize, n, createRng(seed)));
    const m = mean(drawn);
    setSampleSeed(seed);
    setHistory((prev) => [...prev, { round: prev.length + 1, N: popSize, n, mean: m, error: m - trueMean }].slice(-40));
  }

  function changePopSize(size: number) {
    setPopSize(size);
    if (sampleSize > size) setSampleSize(size);
    setSampleSeed(null);
    setHistory([]);
    setCompareSeed(null);
  }

  function changeSampleSize(size: number) {
    setSampleSize(size);
    setSampleSeed(null);
  }

  function newPopulation() {
    setPopSeed(randomSeed());
    setSampleSeed(null);
    setHistory([]);
    setCompareSeed(null);
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        每个小方块代表一件产品，全部方块组成<strong>总体</strong>；点击「随机抽样」后，被抽中的产品变成蓝色，它们组成<strong>样本</strong>。产品长度服从均值约 {MU} mm、标准差约 {SIGMA} mm 的分布，每次抽样都由浏览器实时随机生成。
      </Notice>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">总体数量 N</span>
          {POP_SIZES.map((size) => (
            <Chip key={size} active={popSize === size} onClick={() => changePopSize(size)}>
              {size.toLocaleString()} 件
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">抽样数量 n</span>
          {SAMPLE_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              disabled={size > popSize}
              aria-pressed={sampleSize === size}
              onClick={() => changeSampleSize(size)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                sampleSize === size
                  ? "border-[#2563EB] bg-[#2563EB] text-white"
                  : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB]"
              }`}
            >
              {size} 件
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <ActionButton variant="primary" onClick={draw} disabled={sampleSeed !== null}>
            <Shuffle className="h-4 w-4" />
            随机抽样
          </ActionButton>
          <ActionButton onClick={draw} disabled={sampleSeed === null}>
            <RotateCcw className="h-4 w-4" />
            重新抽样
          </ActionButton>
          <ActionButton onClick={newPopulation}>
            <Factory className="h-4 w-4" />
            换一天的生产（新总体）
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSampleSeed(null);
              setHistory([]);
            }}
            disabled={sampleSeed === null && history.length === 0}
          >
            <Trash2 className="h-4 w-4" />
            清空样本
          </ActionButton>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="总体数量 N" value={`${popSize.toLocaleString()} 件`} />
        <StatCard label="样本数量 n" value={sampleSeed === null ? "0 件（未抽样）" : `${indices.length} 件`} tone="blue" />
        <StatCard
          label="抽取比例 n / N"
          value={sampleSeed === null ? "—" : fmtPct(indices.length / popSize, 2)}
          hint={`选中 ${n} 件时为 ${fmtPct(n / popSize, 2)}`}
        />
        <StatCard label="未抽中的产品" value={`${(popSize - indices.length).toLocaleString()} 件`} />
        <StatCard label="总体参数：真实平均长度 μ" value={`${fmt(trueMean, 3)} mm`} tone="green" hint="教学模拟中才能看到" />
        <StatCard label="总体参数：真实标准差 σ" value={`${fmt(trueStd, 3)} mm`} tone="green" />
        <StatCard label="样本统计量：样本平均长度 x̄" value={sampleSeed === null ? "—" : `${fmt(sampleMean, 3)} mm`} tone="blue" />
        <StatCard
          label="估计误差 x̄ − μ"
          value={sampleSeed === null ? "—" : `${fmt(sampleMean - trueMean, 3)} mm`}
          tone={sampleSeed === null ? "slate" : Math.abs(sampleMean - trueMean) < 0.2 ? "green" : "orange"}
        />
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">生产线总体（{popSize.toLocaleString()} 件产品）</p>
          <div className="flex items-center gap-3 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm" style={{ background: SELECTED }} />
              被抽中
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm" style={{ background: UNSELECTED }} />
              未抽中
            </span>
          </div>
        </div>
        <ProductGridCanvas colors={colors} ariaLabel={`总体 ${popSize} 件产品，其中 ${indices.length} 件被抽中`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">长度分布：总体 vs 样本（各自的比例）</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distData} margin={{ top: 8, right: 8, left: -8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v: number) => fmtPct(v, 0)} />
                <Tooltip formatter={(v) => fmtPct(Number(v), 1)} />
                <Legend />
                <Bar dataKey="population" name="总体" fill="#CBD5E1" isAnimationActive={false} />
                <Bar dataKey="sample" name="样本" fill="#2563EB" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">每次抽样的样本均值（最近 40 次）</p>
          {history.length === 0 ? (
            <p className="flex h-[240px] items-center justify-center text-sm text-[#94A3B8]">点击「随机抽样」后这里会记录每次的样本均值</p>
          ) : (
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="round" tick={{ fontSize: 10, fill: "#64748B" }} />
                  <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v: number) => fmt(v, 1)} />
                  <Tooltip formatter={(v) => `${fmt(Number(v), 3)} mm`} labelFormatter={(l) => `第 ${l} 次`} />
                  <ReferenceLine y={trueMean} stroke="#16A34A" strokeDasharray="4 4" label={{ value: "μ", fill: "#16A34A", fontSize: 11 }} />
                  <Line dataKey="mean" name="样本均值" stroke="#2563EB" strokeWidth={2} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">思考实验：抽 10 件、100 件、500 件有什么区别？</p>
            <p className="text-xs text-[#64748B]">在当前总体中，每种样本量各随机抽样 {COMPARE_REPS} 次，统计样本均值偏离真实均值的程度。</p>
          </div>
          <ActionButton variant="primary" onClick={() => setCompareSeed(randomSeed())}>
            <Shuffle className="h-4 w-4" />
            {compareSeed === null ? "运行对比实验" : "再做一次"}
          </ActionButton>
        </div>
        {compareRows.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">样本量 n</th>
                    <th className="px-3 py-2">样本均值范围（mm）</th>
                    <th className="px-3 py-2">样本均值标准差</th>
                    <th className="px-3 py-2">平均绝对误差</th>
                    <th className="px-3 py-2">最大绝对误差</th>
                  </tr>
                </thead>
                <tbody>
                  {compareRows.map((row) => (
                    <tr key={row.n} className="border-t border-[#F1F5F9] tabular-nums">
                      <td className="px-3 py-2 font-semibold text-[#2563EB]">{row.n}</td>
                      <td className="px-3 py-2">
                        {fmt(row.minMean, 2)} ～ {fmt(row.maxMean, 2)}
                      </td>
                      <td className="px-3 py-2">{fmt(row.sd, 3)}</td>
                      <td className="px-3 py-2">{fmt(row.meanAbsError, 3)}</td>
                      <td className="px-3 py-2">{fmt(row.maxAbsError, 3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={compareRows.map((r) => ({ ...r, label: `n=${r.n}` }))} margin={{ top: 8, right: 8, left: -8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
                  <Tooltip formatter={(v) => `${fmt(Number(v), 3)} mm`} />
                  <Legend />
                  <Bar dataKey="meanAbsError" name="平均绝对误差" fill="#2563EB" isAnimationActive={false} />
                  <Bar dataKey="maxAbsError" name="最大绝对误差" fill="#93C5FD" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {popSize < 500 ? (
              <Notice tone="orange">总体只有 {popSize} 件，无法抽取 500 件，因此只比较了不超过总体数量的样本量。</Notice>
            ) : null}
          </>
        ) : (
          <p className="rounded-lg border border-dashed border-[#CBD5E1] px-4 py-6 text-center text-sm text-[#64748B]">点击「运行对比实验」查看结果</p>
        )}
      </div>

      <Notice tone="orange">
        样本只是总体的一部分，样本不一定完全代表总体：即使抽了 500 件，样本均值也几乎不会恰好等于真实均值。抽样方法（是否随机）和样本数量都会影响估计质量。
      </Notice>
    </div>
  );
}
