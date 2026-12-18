"use client";

import { useMemo, useRef, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Eye, EyeOff, Factory, Repeat, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed, type Rng } from "../../phase14/utils/random";
import { fmt, histogram, normalPdf } from "../../phase14/utils/statistics";
import { NumberField } from "../components/NumberField";
import {
  drawFromPopulation,
  finitePopulationSE,
  generateLengths,
  pointEstimate,
  populationParams,
  repeatedPointEstimates,
  summarizeEstimates,
  type RepeatedEstimate,
} from "../utils/estimation";

const N = 10000;
const SIZE_PRESETS = [10, 30, 100, 500] as const;
const REPEAT_OPTIONS = [100, 500, 1000] as const;
const MAX_RECORDS = 20;

interface SampleRecord {
  id: number;
  n: number;
  xbar: number;
  s2: number;
  s: number;
  error: number;
}

/** 第 76 课：生产线参数估计器 */
export function PointEstimationLab() {
  const [mu, setMu] = useState(100);
  const [sigma, setSigma] = useState(2);
  const [n, setN] = useState(100);
  const [popSeed, setPopSeed] = useState(76000);
  const [showTruth, setShowTruth] = useState(true);
  const [sample, setSample] = useState<number[] | null>(null);
  const [records, setRecords] = useState<SampleRecord[]>([]);
  const [repeat, setRepeat] = useState<RepeatedEstimate[]>([]);
  const [repeatN, setRepeatN] = useState<number | null>(null);
  const rngRef = useRef<Rng | null>(null);
  const counter = useRef(0);

  const population = useMemo(() => generateLengths(N, mu, sigma, popSeed), [mu, sigma, popSeed]);
  const truth = useMemo(() => populationParams(population), [population]);

  function getRng(): Rng {
    if (!rngRef.current) rngRef.current = createRng(randomSeed());
    return rngRef.current;
  }

  function resetResults() {
    setSample(null);
    setRecords([]);
    setRepeat([]);
    setRepeatN(null);
  }

  function drawOnce() {
    const s = drawFromPopulation(population, n, getRng());
    const est = pointEstimate(s, truth.mu);
    counter.current += 1;
    setSample(s);
    setRecords((prev) => [{ id: counter.current, n: s.length, xbar: est.xbar, s2: est.s2, s: est.s, error: est.error }, ...prev].slice(0, MAX_RECORDS));
  }

  function runRepeat(times: number) {
    setRepeat(repeatedPointEstimates(population, truth.mu, n, times, getRng()));
    setRepeatN(n);
  }

  const current = sample ? pointEstimate(sample, truth.mu) : null;
  const previous = records.length > 1 ? records[1] : null;
  const summary = repeat.length > 0 ? summarizeEstimates(repeat) : null;
  const theorySE = finitePopulationSE(truth.sigma, repeatN ?? n, N);

  const sampleDots = useMemo(() => (sample ?? []).map((v, i) => ({ x: v, y: (i % 9) + 1 })), [sample]);

  const hist = useMemo(() => {
    if (repeat.length === 0 || repeatN === null) return [];
    const se = finitePopulationSE(truth.sigma, repeatN, N);
    const lo = truth.mu - 4 * se;
    const hi = truth.mu + 4 * se;
    return histogram(
      repeat.map((r) => r.xbar),
      lo,
      hi,
      30,
    ).map((b) => ({ label: fmt(b.center, 2), density: b.density, theory: normalPdf(b.center, truth.mu, se) }));
  }, [repeat, repeatN, truth]);

  const scatterData = useMemo(() => repeat.map((r) => ({ x: r.trial, y: r.xbar })), [repeat]);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        模拟生产线：程序按你设定的均值和标准差逐件生成 {N.toLocaleString()} 件产品，作为“总体”。总体真实均值 μ、方差 σ² 由这 {N.toLocaleString()} 件实际计算得到——它们只在教学模拟中可见，实际调查中通常未知。
      </Notice>

      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField
            label="生产线设定均值"
            unit="mm"
            value={mu}
            min={90}
            max={110}
            step={0.1}
            slider
            onChange={(v) => {
              setMu(v);
              resetResults();
            }}
          />
          <NumberField
            label="生产线设定标准差"
            unit="mm"
            value={sigma}
            min={0.1}
            max={10}
            step={0.1}
            slider
            onChange={(v) => {
              setSigma(v);
              resetResults();
            }}
          />
          <NumberField label="抽样数量 n" unit={`2 ～ ${N}`} value={n} min={2} max={N} integer onChange={setN} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B]">常用抽样数量：</span>
          {SIZE_PRESETS.map((size) => (
            <Chip key={size} active={n === size} onClick={() => setN(size)}>
              {size} 件
            </Chip>
          ))}
          <button
            type="button"
            onClick={() => setShowTruth((v) => !v)}
            className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#334155] hover:border-[#2563EB]"
          >
            {showTruth ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            教学模式：{showTruth ? "显示真实参数" : "隐藏真实参数（模拟现实）"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton variant="primary" onClick={drawOnce}>
            <Shuffle className="h-4 w-4" />
            随机抽样
          </ActionButton>
          <ActionButton onClick={drawOnce} disabled={!sample}>
            <RotateCcw className="h-4 w-4" />
            重新抽样
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPopSeed(randomSeed());
              resetResults();
            }}
          >
            <Factory className="h-4 w-4" />
            重新生成总体
          </ActionButton>
          <ActionButton onClick={resetResults} disabled={!sample && repeat.length === 0}>
            <Trash2 className="h-4 w-4" />
            清空结果
          </ActionButton>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="样本数量 n" value={current ? `${current.n} 件` : `${n} 件（待抽样）`} />
        <StatCard label="样本均值 x̄（μ 的点估计）" value={current ? `${fmt(current.xbar, 4)} mm` : "—"} tone="blue" />
        <StatCard label="样本方差 s²（σ² 的点估计）" value={current ? `${fmt(current.s2, 4)} mm²` : "—"} tone="blue" />
        <StatCard label="样本标准差 s（σ 的点估计）" value={current ? `${fmt(current.s, 4)} mm` : "—"} tone="blue" />
        <StatCard
          label="总体真实均值 μ（教学模式）"
          value={showTruth ? `${fmt(truth.mu, 4)} mm` : "？（现实中未知）"}
          tone="green"
          hint={showTruth ? `由 ${N} 件逐件计算；设定值 ${fmt(mu, 1)}` : undefined}
        />
        <StatCard
          label="总体真实方差 σ² / 标准差 σ"
          value={showTruth ? `${fmt(truth.variance, 4)} / ${fmt(truth.sigma, 4)}` : "？（现实中未知）"}
          tone="green"
        />
        <StatCard
          label="点估计误差 x̄ − μ"
          value={current ? (showTruth ? `${current.error >= 0 ? "+" : ""}${fmt(current.error, 4)} mm` : "需要知道 μ") : "—"}
          tone={current && showTruth ? "orange" : "slate"}
          hint={current && showTruth ? `|误差| 约为 ${fmt(Math.abs(current.error) / finitePopulationSE(truth.sigma, current.n, N), 2)} 个标准误` : undefined}
        />
        <StatCard
          label="与上一次抽样比较"
          value={previous && current ? `${fmt(current.xbar - previous.xbar, 4)} mm` : "—"}
          hint={previous ? `上一次 x̄ = ${fmt(previous.xbar, 4)}（同一总体，结果不同）` : "点击「重新抽样」后显示"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">本次抽到的 {sample?.length ?? 0} 件产品</p>
          <p className="mb-2 text-xs text-[#64748B]">蓝点：每件产品长度；橙线：样本均值 x̄{showTruth ? "；绿虚线：总体真实均值 μ" : ""}。</p>
          <div className="h-[200px]">
            {sample ? (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 8, right: 12, left: -24, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    domain={[truth.mu - 4 * truth.sigma, truth.mu + 4 * truth.sigma]}
                    tickFormatter={(v: number) => fmt(v, 1)}
                    tick={{ fontSize: 10, fill: "#64748B" }}
                  />
                  <YAxis type="number" dataKey="y" hide domain={[0, 10]} />
                  <Scatter data={sampleDots} fill="#2563EB" fillOpacity={0.55} isAnimationActive={false} />
                  {current ? <ReferenceLine x={current.xbar} stroke="#F97316" strokeWidth={2} /> : null}
                  {showTruth ? <ReferenceLine x={truth.mu} stroke="#16A34A" strokeDasharray="4 4" /> : null}
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-[#94A3B8]">点击「随机抽样」开始</p>
            )}
          </div>
          {sample ? (
            <details className="mt-2 text-xs text-[#475569]">
              <summary className="cursor-pointer text-[#2563EB]">查看全部样本数据（mm）</summary>
              <p className="mt-2 max-h-32 overflow-y-auto break-words rounded-lg bg-[#F8FAFC] p-2 tabular-nums leading-6">
                {sample.map((v) => v.toFixed(2)).join("、")}
              </p>
            </details>
          ) : null}
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-2 text-sm font-semibold text-[#0F172A]">每次抽样结果（最近 {MAX_RECORDS} 次）</p>
          {records.length > 0 ? (
            <div className="max-h-[260px] overflow-auto">
              <table className="w-full min-w-[420px] text-left text-xs tabular-nums">
                <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-2 py-1.5">第几次</th>
                    <th className="px-2 py-1.5">n</th>
                    <th className="px-2 py-1.5">x̄</th>
                    <th className="px-2 py-1.5">s²</th>
                    <th className="px-2 py-1.5">s</th>
                    <th className="px-2 py-1.5">误差 x̄ − μ</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id} className="border-t border-[#F1F5F9]">
                      <td className="px-2 py-1.5 text-[#2563EB]">{r.id}</td>
                      <td className="px-2 py-1.5">{r.n}</td>
                      <td className="px-2 py-1.5">{fmt(r.xbar, 4)}</td>
                      <td className="px-2 py-1.5">{fmt(r.s2, 4)}</td>
                      <td className="px-2 py-1.5">{fmt(r.s, 4)}</td>
                      <td className="px-2 py-1.5">{showTruth ? fmt(r.error, 4) : "？"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="flex h-[200px] items-center justify-center text-sm text-[#94A3B8]">暂无记录</p>
          )}
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-auto text-sm font-semibold text-[#0F172A]">多次抽样实验（每次抽 {n} 件，记录点估计值 x̄）</p>
          {REPEAT_OPTIONS.map((times) => (
            <ActionButton key={times} variant={repeat.length === times && repeatN === n ? "primary" : "ghost"} onClick={() => runRepeat(times)}>
              <Repeat className="h-4 w-4" />
              重复抽样 {times} 次
            </ActionButton>
          ))}
        </div>

        {summary && repeatN !== null ? (
          <>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-sm text-[#1E3A8A]">
                <p className="mb-1 font-semibold">随机模拟结果（{summary.count} 次，n = {repeatN}）</p>
                <ul className="space-y-0.5 tabular-nums">
                  <li>所有 x̄ 的平均：{fmt(summary.meanXbar, 4)} mm</li>
                  <li>所有 x̄ 的标准差：{fmt(summary.sdXbar, 4)} mm</li>
                  <li>所有 s² 的平均：{fmt(summary.meanS2, 4)} mm²</li>
                  <li>平均 |误差|：{showTruth ? `${fmt(summary.meanAbsError, 4)} mm` : "需要知道 μ"}</li>
                  <li>最大 |误差|：{showTruth ? `${fmt(summary.maxAbsError, 4)} mm` : "需要知道 μ"}</li>
                </ul>
              </div>
              <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-sm text-[#166534]">
                <p className="mb-1 font-semibold">理论值（由总体参数计算）</p>
                {showTruth ? (
                  <ul className="space-y-0.5 tabular-nums">
                    <li>E(X̄) = μ = {fmt(truth.mu, 4)} mm（无偏）</li>
                    <li>
                      SE = σ/√n · √((N−n)/(N−1)) = {fmt(theorySE, 4)} mm
                    </li>
                    <li>E(S²) ≈ σ² = {fmt(truth.variance, 4)} mm²</li>
                    <li>平均 |误差| ≈ 0.798 × SE = {fmt(Math.sqrt(2 / Math.PI) * theorySE, 4)} mm</li>
                  </ul>
                ) : (
                  <p>真实参数已隐藏。</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-1 text-xs text-[#64748B]">每次得到的点估计值（横轴：第几次抽样）</p>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 8, right: 12, left: -4, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" dataKey="x" domain={[1, repeat.length]} tick={{ fontSize: 10, fill: "#64748B" }} />
                      <YAxis type="number" dataKey="y" domain={["auto", "auto"]} tickFormatter={(v: number) => fmt(v, 2)} tick={{ fontSize: 10, fill: "#64748B" }} />
                      <Tooltip formatter={(v) => fmt(Number(v), 4)} />
                      {showTruth ? <ReferenceLine y={truth.mu} stroke="#16A34A" strokeWidth={2} strokeDasharray="5 4" /> : null}
                      <Scatter data={scatterData} fill="#2563EB" fillOpacity={0.45} isAnimationActive={false} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div>
                <p className="mb-1 text-xs text-[#64748B]">点估计值的分布：蓝柱为模拟频率密度，橙线为理论正态曲线</p>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={hist} margin={{ top: 8, right: 12, left: -4, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748B" }} interval={5} />
                      <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
                      <Tooltip formatter={(v) => fmt(Number(v), 3)} labelFormatter={(l) => `x̄ ≈ ${l}`} />
                      <Bar dataKey="density" name="模拟" fill="#93C5FD" isAnimationActive={false} />
                      {showTruth ? <Line dataKey="theory" name="理论" stroke="#F97316" dot={false} strokeWidth={2} isAnimationActive={false} /> : null}
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        ) : (
          <p className="rounded-lg border border-dashed border-[#CBD5E1] px-4 py-6 text-center text-sm text-[#64748B]">选择重复次数，观察点估计值如何围绕真实均值波动</p>
        )}
      </div>

      <Notice tone="orange">
        点估计是一个估计结果，不保证等于总体真实参数。每次抽样的 x̄ 都不同，几乎从不恰好等于 μ；重复多次时它们的平均接近 μ（无偏），波动大小约为标准误 σ/√n。真实总体参数仅在教学模拟中可见，实际调查中通常未知。
      </Notice>
    </div>
  );
}
