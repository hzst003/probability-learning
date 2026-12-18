"use client";

import { useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Eye, EyeOff, Repeat, Shuffle, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { compareEstimationQuality, drawNormalSample, pointEstimate, type PointEstimate } from "../utils/estimation";
import { createRng, randomSeed, type Rng } from "../utils/random";
import { fmt, fmtPct, mean } from "../utils/statistics";

const SAMPLE_SIZES = [10, 30, 100, 500] as const;
const COMPARE_REPS = 200;
const TOLERANCE = 0.5;
const MAX_HISTORY = 200;

interface TrialRecord extends PointEstimate {
  trial: number;
}

/** 第 75 课：总体平均尺寸估计实验室 */
export function ParameterEstimationLab() {
  const [mu, setMu] = useState(100);
  const [sigma, setSigma] = useState(2);
  const [n, setN] = useState<number>(30);
  const [showTruth, setShowTruth] = useState(true);
  const [sample, setSample] = useState<number[] | null>(null);
  const [history, setHistory] = useState<TrialRecord[]>([]);
  const [compareSeed, setCompareSeed] = useState<number | null>(null);
  const rngRef = useRef<Rng | null>(null);

  function getRng(): Rng {
    if (!rngRef.current) rngRef.current = createRng(randomSeed());
    return rngRef.current;
  }

  function clearAll() {
    setSample(null);
    setHistory([]);
    setCompareSeed(null);
  }

  function runTrials(times: number) {
    const rng = getRng();
    const records: PointEstimate[] = [];
    let last: number[] = [];
    for (let t = 0; t < times; t += 1) {
      last = drawNormalSample(mu, sigma, n, rng);
      records.push(pointEstimate(last, mu));
    }
    setSample(last);
    setHistory((prev) => {
      const start = prev.length > 0 ? prev[prev.length - 1].trial + 1 : 1;
      return [...prev, ...records.map((r, i) => ({ ...r, trial: start + i }))].slice(-MAX_HISTORY);
    });
  }

  const current = sample ? pointEstimate(sample, mu) : null;
  const avgEstimate = mean(history.map((h) => h.xbar));
  const avgAbsError = mean(history.map((h) => Math.abs(h.error)));

  const sampleDots = useMemo(
    () => (sample ?? []).map((v, i) => ({ x: v, y: (i % 9) + 1 })),
    [sample],
  );

  const quality = useMemo(
    () => (compareSeed === null ? [] : compareEstimationQuality(mu, sigma, SAMPLE_SIZES, COMPARE_REPS, TOLERANCE, compareSeed)),
    [compareSeed, mu, sigma],
  );
  const qualityDots = useMemo(
    () =>
      quality.flatMap((row, k) =>
        row.estimates.map((e, i) => ({ x: k + 1 + (((i * 37) % 61) / 61 - 0.5) * 0.5, y: e })),
      ),
    [quality],
  );

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        这是一条模拟生产线：先由你设定“总体真实平均长度 μ”和“总体标准差 σ”（现实中它们是未知的），然后随机抽取 n 件产品，用样本均值 x̄ 作为 μ 的点估计。打开教学模式可以看到真实值，从而检验估计误差。
      </Notice>

      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm text-[#334155]">
            总体真实平均长度 μ：<span className="font-semibold tabular-nums text-[#2563EB]">{fmt(mu, 1)} mm</span>
            <input
              type="range"
              min={95}
              max={105}
              step={0.1}
              value={mu}
              onChange={(e) => {
                setMu(Number(e.target.value));
                clearAll();
              }}
              className="mt-2 w-full"
            />
          </label>
          <label className="text-sm text-[#334155]">
            总体标准差 σ：<span className="font-semibold tabular-nums text-[#2563EB]">{fmt(sigma, 1)} mm</span>
            <input
              type="range"
              min={0.5}
              max={5}
              step={0.1}
              value={sigma}
              onChange={(e) => {
                setSigma(Number(e.target.value));
                clearAll();
              }}
              className="mt-2 w-full"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B]">抽样数量 n：</span>
          {SAMPLE_SIZES.map((size) => (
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
            教学模式：{showTruth ? "显示真实均值" : "隐藏真实均值"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton variant="primary" onClick={() => runTrials(1)}>
            <Shuffle className="h-4 w-4" />
            随机抽样一次
          </ActionButton>
          <ActionButton onClick={() => runTrials(20)}>
            <Repeat className="h-4 w-4" />
            重复抽样 20 次
          </ActionButton>
          <ActionButton onClick={clearAll} disabled={history.length === 0}>
            <Trash2 className="h-4 w-4" />
            清空记录
          </ActionButton>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="总体真实均值 μ（教学模式）"
          value={showTruth ? `${fmt(mu, 2)} mm` : "？（现实中未知）"}
          tone="green"
        />
        <StatCard label="本次样本均值 x̄ = μ 的点估计" value={current ? `${fmt(current.xbar, 3)} mm` : "—"} tone="blue" />
        <StatCard
          label="估计误差 x̄ − μ"
          value={current ? (showTruth ? `${fmt(current.error, 3)} mm` : "需要知道 μ") : "—"}
          tone={current && showTruth ? (Math.abs(current.error) <= TOLERANCE ? "green" : "orange") : "slate"}
        />
        <StatCard label="样本数量 n" value={`${n} 件`} hint={current ? `样本标准差 s = ${fmt(current.s, 3)}（σ 的估计）` : undefined} />
        <StatCard label="重复抽样次数" value={history.length} hint={history.length >= MAX_HISTORY ? `仅保留最近 ${MAX_HISTORY} 次` : undefined} />
        <StatCard
          label="所有估计的平均 / 平均绝对误差"
          value={history.length > 0 ? `${fmt(avgEstimate, 3)}` : "—"}
          hint={history.length > 0 && showTruth ? `平均 |误差| = ${fmt(avgAbsError, 3)} mm` : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">本次抽到的 {sample?.length ?? 0} 件产品</p>
          <p className="mb-2 text-xs text-[#64748B]">蓝点为每件产品长度；橙线为样本均值 x̄{showTruth ? "，绿线为真实均值 μ" : ""}。</p>
          <div className="h-[220px]">
            {sample ? (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 8, right: 12, left: -24, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" dataKey="x" domain={[mu - 4 * sigma, mu + 4 * sigma]} tickFormatter={(v: number) => fmt(v, 1)} tick={{ fontSize: 10, fill: "#64748B" }} />
                  <YAxis type="number" dataKey="y" hide domain={[0, 10]} />
                  <Scatter data={sampleDots} fill="#2563EB" fillOpacity={0.6} isAnimationActive={false} />
                  {current ? <ReferenceLine x={current.xbar} stroke="#F97316" strokeWidth={2} /> : null}
                  {showTruth ? <ReferenceLine x={mu} stroke="#16A34A" strokeDasharray="4 4" /> : null}
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-[#94A3B8]">点击「随机抽样一次」开始</p>
            )}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">每次的估计结果</p>
          <p className="mb-2 text-xs text-[#64748B]">每次抽样都得到不同的 x̄；它们围绕真实均值上下波动。</p>
          <div className="h-[220px]">
            {history.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="trial" tick={{ fontSize: 10, fill: "#64748B" }} />
                  <YAxis domain={["auto", "auto"]} tickFormatter={(v: number) => fmt(v, 1)} tick={{ fontSize: 10, fill: "#64748B" }} />
                  <Tooltip
                    formatter={(v) => `${fmt(Number(v), 3)} mm`}
                    labelFormatter={(l) => `第 ${l} 次`}
                  />
                  {showTruth ? <ReferenceLine y={mu} stroke="#16A34A" strokeDasharray="4 4" /> : null}
                  <Line dataKey="xbar" name="样本均值" stroke="#2563EB" strokeWidth={1.5} dot={{ r: 2 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-[#94A3B8]">暂无记录</p>
            )}
          </div>
        </div>
      </div>

      {showTruth && history.length > 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">估计值与真实值的差距（x̄ − μ）</p>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history} margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="trial" tick={{ fontSize: 10, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 10, fill: "#64748B" }} />
                <Tooltip formatter={(v) => `${fmt(Number(v), 3)} mm`} labelFormatter={(l) => `第 ${l} 次`} />
                <ReferenceLine y={0} stroke="#94A3B8" />
                <Bar dataKey="error" name="误差" isAnimationActive={false}>
                  {history.map((h) => (
                    <Cell key={h.trial} fill={Math.abs(h.error) <= TOLERANCE ? "#93C5FD" : "#FDBA74"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-[#64748B]">蓝色：|误差| ≤ {TOLERANCE} mm；橙色：误差超过 {TOLERANCE} mm。</p>
        </div>
      ) : null}

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">估计质量比较：n = 10、30、100、500 各估计 {COMPARE_REPS} 次</p>
            <p className="text-xs text-[#64748B]">使用当前设置的 μ = {fmt(mu, 1)}、σ = {fmt(sigma, 1)}。</p>
          </div>
          <ActionButton variant="primary" onClick={() => setCompareSeed(randomSeed())}>
            <BarChart3 className="h-4 w-4" />
            {compareSeed === null ? "运行估计质量比较" : "重新比较"}
          </ActionButton>
        </div>
        {quality.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm tabular-nums">
                <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">n</th>
                    <th className="px-3 py-2">估计值的平均</th>
                    <th className="px-3 py-2">估计值标准差</th>
                    <th className="px-3 py-2">理论 σ/√n</th>
                    <th className="px-3 py-2">平均 |误差|</th>
                    <th className="px-3 py-2">最大 |误差|</th>
                    <th className="px-3 py-2">|误差| ≤ {TOLERANCE}</th>
                  </tr>
                </thead>
                <tbody>
                  {quality.map((row) => (
                    <tr key={row.n} className="border-t border-[#F1F5F9]">
                      <td className="px-3 py-2 font-semibold text-[#2563EB]">{row.n}</td>
                      <td className="px-3 py-2">{fmt(row.meanOfEstimates, 3)}</td>
                      <td className="px-3 py-2">{fmt(row.sdOfEstimates, 4)}</td>
                      <td className="px-3 py-2">{fmt(row.theorySE, 4)}</td>
                      <td className="px-3 py-2">{fmt(row.meanAbsError, 4)}</td>
                      <td className="px-3 py-2">{fmt(row.maxAbsError, 4)}</td>
                      <td className="px-3 py-2">{fmtPct(row.withinTolerance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 8, right: 12, left: -8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    domain={[0.5, 4.5]}
                    ticks={[1, 2, 3, 4]}
                    tickFormatter={(v: number) => `n=${SAMPLE_SIZES[Math.round(v) - 1] ?? ""}`}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                  />
                  <YAxis type="number" dataKey="y" domain={["auto", "auto"]} tickFormatter={(v: number) => fmt(v, 1)} tick={{ fontSize: 10, fill: "#64748B" }} />
                  <Legend />
                  <ReferenceLine y={mu} stroke="#16A34A" strokeDasharray="4 4" label={{ value: "真实 μ", fill: "#16A34A", fontSize: 11, position: "insideTopRight" }} />
                  <Scatter name={`每个点是一次估计（共 ${COMPARE_REPS}×4 次）`} data={qualityDots} fill="#2563EB" fillOpacity={0.35} isAnimationActive={false} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          <p className="rounded-lg border border-dashed border-[#CBD5E1] px-4 py-6 text-center text-sm text-[#64748B]">点击「运行估计质量比较」查看结果</p>
        )}
      </div>

      <Notice tone="orange">
        一次抽样的结果不一定准确。样本均值只是对总体均值的估计，几乎从不恰好等于真实总体均值；样本量越大，估计值越集中在真实值附近，但误差仍然存在。
      </Notice>
    </div>
  );
}
