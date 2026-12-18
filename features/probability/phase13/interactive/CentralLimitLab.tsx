"use client";

import { useMemo, useState } from "react";
import {
  Bar,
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
import { RotateCcw } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import {
  createRng,
  drawSampleMean,
  fmt,
  histogram,
  overlayNormalCurve,
  type PopulationKind,
  randomSeed,
  referencePopulation,
  repeatedMeans,
  standardError,
  summarizeMeans,
} from "../utils/statistics";

const KIND_LABEL: Record<PopulationKind, string> = {
  normal: "正态分布",
  uniform: "均匀分布",
  skewed: "右偏分布",
  bimodal: "双峰分布",
};

/** 第 66 课：中心极限定理实验室 */
export function CentralLimitLab() {
  const [kind, setKind] = useState<PopulationKind>("skewed");
  const [n, setN] = useState(30);
  const [mu, setMu] = useState(100);
  const [sigma, setSigma] = useState(2);
  const [means, setMeans] = useState<number[]>([]);
  const [lastSample, setLastSample] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  const popRef = useMemo(() => referencePopulation(kind, mu, sigma, 2000, 66001 + kind.length), [kind, mu, sigma]);
  const se = standardError(sigma, n);
  const stats = summarizeMeans(means);

  const popHist = useMemo(() => {
    const lo = mu - 5 * sigma;
    const hi = mu + 5 * sigma;
    return histogram(popRef, lo, hi, 24);
  }, [popRef, mu, sigma]);

  const meanChart = useMemo(() => {
    if (means.length === 0) return [];
    const spread = Math.max(0.2, 4 * se);
    const bins = histogram(means, mu - spread, mu + spread, 22);
    return overlayNormalCurve(bins, mu, se, means.length);
  }, [means, mu, se]);

  function sampleOnce() {
    const rng = createRng(randomSeed());
    const { sample, mean: m } = drawSampleMean(kind, n, mu, sigma, rng);
    setLastSample(sample);
    setMeans((prev) => [...prev, m]);
  }

  async function sampleMany(count: number) {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 0));
    const rng = createRng(randomSeed());
    const batch = repeatedMeans(kind, n, count, mu, sigma, rng);
    setMeans((prev) => [...prev, ...batch]);
    if (batch.length > 0) {
      const last = drawSampleMean(kind, n, mu, sigma, rng);
      setLastSample(last.sample);
    }
    setBusy(false);
  }

  function clear() {
    setMeans([]);
    setLastSample([]);
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        左侧是总体形状，右侧是「重复抽 n 件再算平均」得到的样本均值分布。原始分布可以偏斜；n
        足够大时，右侧往往更接近钟形。中心极限定理是极限近似，不是任意小 n 的保证。
      </Notice>

      <div className="flex flex-wrap gap-2">
        <span className="self-center text-xs text-[#64748B]">总体：</span>
        {(Object.keys(KIND_LABEL) as PopulationKind[]).map((k) => (
          <Chip
            key={k}
            active={kind === k}
            onClick={() => {
              setKind(k);
              clear();
            }}
          >
            {KIND_LABEL[k]}
          </Chip>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm text-[#334155]">
          每次抽样数量 n
          <input
            type="range"
            min={5}
            max={200}
            value={n}
            onChange={(e) => {
              setN(Number(e.target.value));
              clear();
            }}
            className="mt-1 w-full"
          />
          <span className="tabular-nums text-[#2563EB]">{n}</span>
        </label>
        <label className="text-sm text-[#334155]">
          总体均值 μ
          <input
            type="range"
            min={90}
            max={110}
            step={0.5}
            value={mu}
            onChange={(e) => {
              setMu(Number(e.target.value));
              clear();
            }}
            className="mt-1 w-full"
          />
          <span className="tabular-nums text-[#2563EB]">{mu} mm</span>
        </label>
        <label className="text-sm text-[#334155]">
          总体标准差 σ
          <input
            type="range"
            min={0.5}
            max={5}
            step={0.1}
            value={sigma}
            onChange={(e) => {
              setSigma(Number(e.target.value));
              clear();
            }}
            className="mt-1 w-full"
          />
          <span className="tabular-nums text-[#2563EB]">{sigma} mm</span>
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <ActionButton variant="primary" onClick={sampleOnce} disabled={busy}>
            抽样一次
          </ActionButton>
          <ActionButton onClick={() => sampleMany(100)} disabled={busy}>
            抽样 100 次
          </ActionButton>
          <ActionButton onClick={() => sampleMany(1000)} disabled={busy}>
            抽样 1000 次
          </ActionButton>
          <ActionButton onClick={clear} disabled={busy}>
            <RotateCcw className="h-4 w-4" />
            清空实验
          </ActionButton>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="总体均值 μ" value={`${fmt(mu, 2)} mm`} tone="blue" />
        <StatCard label="理论标准误 SE" value={`${fmt(se, 4)} mm`} hint="σ/√n" tone="blue" />
        <StatCard label="已累计均值个数" value={means.length} tone="slate" />
        <StatCard label="实际均值的平均" value={means.length ? `${fmt(stats.meanOfMeans, 3)} mm` : "—"} tone="green" />
        <StatCard
          label="实际均值的标准差"
          value={means.length > 1 ? `${fmt(stats.stdOfMeans, 4)} mm` : "—"}
          hint="应接近 SE"
          tone="green"
        />
      </div>

      {lastSample.length > 0 ? (
        <p className="text-xs text-[#64748B]">
          最近一次样本均值 = {fmt(meanOf(lastSample), 3)} mm（n={lastSample.length}）
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">A. 原始总体分布（参考样本）</p>
          <p className="mb-2 text-xs text-[#64748B]">横轴：产品长度（mm）；纵轴：频数</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={popHist} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 0)} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip />
                <ReferenceLine x={mu} stroke="#64748B" strokeDasharray="4 4" />
                <Bar dataKey="count" name="频数" fill="#93C5FD" isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">B. 样本均值的抽样分布</p>
          <p className="mb-2 text-xs text-[#64748B]">横轴：X̄；纵轴：频数；橙线为理论 N(μ, SE²)</p>
          <div className="h-[260px]">
            {means.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#94A3B8]">先点「抽样一次」或「抽样 1000 次」</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={meanChart} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="center" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => fmt(Number(v), 2)} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                  <Tooltip />
                  <Legend />
                  <ReferenceLine x={mu} stroke="#64748B" strokeDasharray="4 4" />
                  <Bar dataKey="count" name="频数" fill="#86EFAC" isAnimationActive={false} />
                  <Line type="monotone" dataKey="theory" name="理论正态" stroke="#F97316" strokeWidth={2} dot={false} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function meanOf(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((s, v) => s + v, 0) / values.length;
}
