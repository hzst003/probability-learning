"use client";

import { useMemo, useState } from "react";
import { RefreshCw, RotateCcw } from "lucide-react";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { HistogramPlot, type VBand, type VLine } from "../charts/HistogramPlot";
import { ProductScatter, type HBand } from "../charts/ProductScatter";
import {
  NORMAL_RULE,
  fmt,
  fmtPercent,
  fmtSigned,
  histogram,
  normalPdf,
  randomSeed,
  shareWithin,
  standardNormals,
  summarize,
} from "../utils/stats";

const TARGET = 100;
const COUNTS = [10, 50, 100, 500] as const;
const INITIAL_SEED = 20260545;
const DOMAIN_LO = 85;
const DOMAIN_HI = 115;
const BIN_WIDTH = 0.5;
const STABLE_SIGMA = 0.3;
const UNSTABLE_SIGMA = 2;
const DEFAULT_SIGMA = 0.6;

function toLengths(z: number[], mu: number, sigma: number): number[] {
  return z.map((v) => mu + sigma * v);
}

/** 第 45 课：产品质量稳定性实验室 */
export function StabilityLab() {
  const [mu, setMu] = useState(100);
  const [sigma, setSigma] = useState(DEFAULT_SIGMA);
  const [count, setCount] = useState<number>(100);
  const [tolerance, setTolerance] = useState(1);
  const [seed, setSeed] = useState(INITIAL_SEED);
  const [mode, setMode] = useState<"density" | "count">("count");

  /** 同一批标准正态随机数，通过 μ + σ·z 变换成产品长度：拖动 σ 时，每个点都在“同一个位置”上伸缩 */
  const z = useMemo(() => standardNormals(count, seed), [count, seed]);
  const xs = useMemo(() => toLengths(z, mu, sigma), [z, mu, sigma]);
  const s = useMemo(() => summarize(xs), [xs]);
  const maxDev = xs.reduce((m, x) => Math.max(m, Math.abs(x - TARGET)), 0);
  const inTol = xs.filter((x) => Math.abs(x - TARGET) <= tolerance + 1e-9).length / Math.max(1, xs.length);

  const bins = useMemo(() => histogram(xs, DOMAIN_LO, DOMAIN_HI, Math.round((DOMAIN_HI - DOMAIN_LO) / BIN_WIDTH)), [xs]);

  const compare = [
    { name: "稳定生产线", sigmaSet: STABLE_SIGMA },
    { name: "不稳定生产线", sigmaSet: UNSTABLE_SIGMA },
  ].map((row) => {
    const values = toLengths(z, mu, row.sigmaSet);
    return {
      ...row,
      stats: summarize(values),
      maxDev: values.reduce((m, x) => Math.max(m, Math.abs(x - TARGET)), 0),
      pass: values.filter((x) => Math.abs(x - TARGET) <= tolerance + 1e-9).length / Math.max(1, values.length),
    };
  });
  const sigmaBands: HBand[] = [3, 2, 1].map((k, i) => ({
    y1: s.mean - k * s.std,
    y2: s.mean + k * s.std,
    color: "#2563EB",
    opacity: [0.07, 0.1, 0.16][i],
  }));
  const histBands: VBand[] = [3, 2, 1].map((k, i) => ({
    x1: s.mean - k * s.std,
    x2: s.mean + k * s.std,
    color: "#2563EB",
    opacity: [0.07, 0.1, 0.16][i],
  }));
  const vLines: VLine[] = [
    { x: s.mean, label: "平均值", color: "#16A34A", position: "insideTopRight", dashed: false },
    { x: TARGET, label: "目标 100", color: "#64748B", position: "insideTopLeft" },
  ];

  function regenerate() {
    setSeed(randomSeed());
  }

  function resetAll() {
    setMu(100);
    setSigma(DEFAULT_SIGMA);
    setCount(100);
    setTolerance(1);
    setSeed(INITIAL_SEED);
    setMode("count");
  }

  const biased = Math.abs(s.mean - TARGET) > Math.max(0.05, tolerance * 0.2);
  let verdict: { tone: "green" | "orange" | "red" | "blue"; text: string };
  if (s.std < 1e-9) {
    verdict = {
      tone: biased ? "red" : "blue",
      text: `σ = 0：所有产品长度完全相同（都是 ${fmt(s.mean, 3)} mm），没有任何波动。${biased ? ` 但平均值偏离目标 ${fmtSigned(s.mean - TARGET, 3)} mm——稳定不等于合格，这是系统性偏差。` : ""}`,
    };
  } else if (biased) {
    verdict = {
      tone: "red",
      text: `标准差只有 ${fmt(s.std, 3)} mm，产品很集中，但平均值 ${fmt(s.mean, 3)} mm 偏离目标 ${fmtSigned(s.mean - TARGET, 3)} mm：波动小 ≠ 合格，系统性偏差需要通过调整设备的平均值来消除。`,
    };
  } else {
    verdict = {
      tone: s.std <= tolerance / 3 ? "green" : "orange",
      text:
        s.std <= tolerance / 3
          ? `平均值接近目标，标准差 ${fmt(s.std, 3)} mm 较小（3σ = ${fmt(3 * s.std, 3)} mm 不超过公差 ±${fmt(tolerance, 1)} mm）：生产稳定。`
          : `标准差 ${fmt(s.std, 3)} mm 偏大（3σ = ${fmt(3 * s.std, 3)} mm 超过公差 ±${fmt(tolerance, 1)} mm）：产品之间差异明显，需要提高稳定性。`,
    };
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="text-sm font-semibold text-[#0F172A]">① 生产状态（目标长度固定为 100 mm）</p>
            <SliderField
              label="平均长度 μ（设备设定的平均值）"
              value={mu}
              min={98}
              max={102}
              step={0.05}
              format={(v) => `${v.toFixed(2)} mm`}
              onChange={setMu}
            />
            <SliderField
              label="标准差 σ（波动大小）"
              value={sigma}
              min={0}
              max={3}
              step={0.05}
              format={(v) => `${v.toFixed(2)} mm`}
              onChange={setSigma}
              hint="σ = 0 表示所有产品长度完全相同；σ 越大，产品越分散。"
            />
            <SliderField
              label="公差（合格范围：目标 ± 公差）"
              value={tolerance}
              min={0.2}
              max={3}
              step={0.1}
              format={(v) => `±${v.toFixed(1)} mm`}
              onChange={setTolerance}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#0F172A]">② 预设与样本数量</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="预设">
              <Chip active={Math.abs(sigma - STABLE_SIGMA) < 1e-9} onClick={() => setSigma(STABLE_SIGMA)}>
                稳定生产线（σ = {STABLE_SIGMA}）
              </Chip>
              <Chip active={Math.abs(sigma - UNSTABLE_SIGMA) < 1e-9} onClick={() => setSigma(UNSTABLE_SIGMA)}>
                不稳定生产线（σ = {UNSTABLE_SIGMA}）
              </Chip>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="样本数量">
              {COUNTS.map((c) => (
                <Chip key={c} active={count === c} onClick={() => setCount(c)}>
                  {c} 件
                </Chip>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={regenerate}>
              <RefreshCw className="h-4 w-4" />
              重新生成产品
            </ActionButton>
            <ActionButton onClick={resetAll}>
              <RotateCcw className="h-4 w-4" />
              恢复默认
            </ActionButton>
          </div>
        </div>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="平均长度" tone="blue" value={`${fmt(s.mean, 3)} mm`} hint={`目标 100 mm，差 ${fmtSigned(s.mean - TARGET, 3)} mm`} />
            <StatCard label="标准差 σ（样本）" tone="orange" value={`${fmt(s.std, 3)} mm`} hint={`设定值 ${fmt(sigma, 2)} mm`} />
            <StatCard label="合格率（目标 ± 公差）" tone={inTol >= 0.95 ? "green" : "red"} value={fmtPercent(inTol, 1)} />
            <StatCard label="最大值" tone="slate" value={`${fmt(s.max, 3)} mm`} />
            <StatCard label="最小值" tone="slate" value={`${fmt(s.min, 3)} mm`} />
            <StatCard label="最大偏差（离目标最远）" tone="red" value={`${fmt(maxDev, 3)} mm`} />
          </div>
          <Notice tone={verdict.tone}>{verdict.text}</Notice>

          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full min-w-[460px] text-left text-sm tabular-nums">
              <caption className="px-3 pt-2 text-left text-xs text-[#64748B]">稳定 vs 不稳定：同一批随机数，平均长度 {fmt(mu, 2)} mm 不变，只改变 σ</caption>
              <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
                <tr>
                  <th className="px-3 py-2">生产状态</th>
                  <th className="px-3 py-2">设定 σ</th>
                  <th className="px-3 py-2">样本 σ</th>
                  <th className="px-3 py-2">最大偏差</th>
                  <th className="px-3 py-2">合格率</th>
                </tr>
              </thead>
              <tbody>
                {compare.map((row, i) => (
                  <tr key={row.name} className={i % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}>
                    <td className="px-3 py-1.5 font-medium">{row.name}</td>
                    <td className="px-3 py-1.5">{fmt(row.sigmaSet, 2)}</td>
                    <td className="px-3 py-1.5">{fmt(row.stats.std, 3)}</td>
                    <td className="px-3 py-1.5">{fmt(row.maxDev, 3)} mm</td>
                    <td className="px-3 py-1.5 font-semibold">{fmtPercent(row.pass, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">① 产品长度散点图（深浅蓝色带 = ±1σ、±2σ、±3σ）</p>
          <ProductScatter
            series={[{ name: "产品长度", color: "#2563EB", values: xs }]}
            yDomain={[DOMAIN_LO + 1, DOMAIN_HI - 1]}
            bands={sigmaBands}
            lines={[
              { y: s.mean, label: "平均值", color: "#16A34A", dashed: false, position: "insideTopRight" },
              { y: TARGET, label: "目标 100", color: "#64748B", position: "insideBottomRight" },
            ]}
            ariaLabel="产品长度散点图，含平均值与正负一二三倍标准差区间"
            height={310}
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[#0F172A]">② 产品长度直方图</p>
            <div className="ml-auto flex gap-2" role="group" aria-label="纵轴含义">
              <Chip active={mode === "count"} onClick={() => setMode("count")}>
                频数
              </Chip>
              <Chip active={mode === "density"} onClick={() => setMode("density")}>
                频率密度 + 正态曲线
              </Chip>
            </div>
          </div>
          <HistogramPlot
            bins={bins}
            mode={mode}
            bands={histBands}
            lines={vLines}
            curve={s.std > 1e-9 ? { fn: (x) => normalPdf(x, s.mean, s.std), name: "正态曲线（同平均值、同标准差）" } : undefined}
            xTitle="产品长度（mm，组中心）"
            ariaLabel="产品长度直方图，含平均值与正负一二三倍标准差区间"
            height={310}
          />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#0F172A]">经验规则检验：落在 平均值 ± kσ 内的产品比例</p>
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full min-w-[460px] text-left text-sm tabular-nums">
            <thead className="bg-[#EFF6FF] text-[#1D4ED8]">
              <tr>
                <th className="px-3 py-2">区间</th>
                <th className="px-3 py-2">范围（mm）</th>
                <th className="px-3 py-2">样本中的实际比例</th>
                <th className="px-3 py-2">正态分布的理论比例</th>
              </tr>
            </thead>
            <tbody>
              {NORMAL_RULE.map((rule, i) => (
                <tr key={rule.k} className={i % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}>
                  <td className="px-3 py-1.5 font-medium">平均值 ± {rule.k}σ</td>
                  <td className="px-3 py-1.5">
                    {fmt(s.mean - rule.k * s.std, 2)} ~ {fmt(s.mean + rule.k * s.std, 2)}
                  </td>
                  <td className="px-3 py-1.5 font-semibold text-[#1D4ED8]">{fmtPercent(shareWithin(xs, s.mean, s.std, rule.k), 1)}</td>
                  <td className="px-3 py-1.5">{fmtPercent(rule.share, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Notice tone="orange">
          这里的数据是用正态分布模拟的，所以样本比例会接近 68%、95%、99.7%（样本越多越接近）。这套比例只适用于近似正态分布的数据；
          对严重偏斜、有明显离群点或多峰的数据，不能直接套用。
        </Notice>
      </div>
    </div>
  );
}
