"use client";

import "katex/dist/katex.min.css";
import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { RotateCcw, Shuffle } from "lucide-react";
import { SliderField } from "../../phase03/components/SliderField";
import {
  binomialMean,
  binomialPmfArray,
  binomialSd,
  binomialVariance,
  cdfOfArray,
  chooseBig,
  fmtNum,
  fmtProb,
  fmtProbPercent,
  modesOfArray,
  pmfTotal,
  sampleBinomial,
  tailOfArray,
  tally,
  texBig,
  texProb,
  visibleRange,
} from "../utils/discrete";
import { DistChart } from "../charts/DistChart";
import { ActionButton, Chip, Notice, PlaceholderBox, StatCard, SumCheck } from "./ui";

const BATCH_SIZES = [100, 1000, 10000] as const;

interface BatchResult {
  size: number;
  counts: number[];
  samples: number[];
}

/** 第 26 课：产品合格率模拟器（二项分布实验室） */
export function BinomialLab() {
  const [n, setN] = useState(100);
  const [percent, setPercent] = useState(95);
  const [kRaw, setK] = useState(95);
  const [batch, setBatch] = useState<BatchResult | null>(null);

  const p = percent / 100;
  const k = Math.min(Math.max(0, kRaw), n);

  const model = useMemo(() => {
    const pmf = binomialPmfArray(n, p);
    const check = pmfTotal(pmf);
    const [lo, hi] = visibleRange(pmf, 1e-4);
    const failModes = modesOfArray(pmf).map((x) => n - x).sort((a, b) => a - b);
    return { pmf, check, lo, hi, failModes };
  }, [n, p]);

  const { pmf, check, lo, hi } = model;
  const pk = pmf[k] ?? 0;
  const atMost = cdfOfArray(pmf, k);
  const atLeast = tailOfArray(pmf, k);
  const mean = binomialMean(n, p);
  const variance = binomialVariance(n, p);
  const sd = binomialSd(n, p);

  const labels = Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i));
  const theory = pmf.slice(lo, hi + 1);
  const simulatedFreq = batch ? theory.map((_, i) => (batch.counts[lo + i] ?? 0) / batch.size) : undefined;
  const selectedIndex = k >= lo && k <= hi ? k - lo : null;

  function resetBatch() {
    setBatch(null);
  }

  function runBatch(size: number) {
    const samples: number[] = [];
    for (let i = 0; i < size; i += 1) {
      samples.push(sampleBinomial(n, p));
    }
    setBatch({ size, counts: tally(samples, n), samples });
  }

  const pStr = String(percent / 100);
  const qStr = String(Math.round((100 - percent)) / 100);
  const comb = chooseBig(n, k);

  const simMean = batch ? batch.samples.reduce((a, b) => a + b, 0) / batch.size : Number.NaN;
  const simVar = batch ? batch.samples.reduce((a, v) => a + (v - simMean) * (v - simMean), 0) / batch.size : Number.NaN;
  const simAtK = batch ? (batch.counts[k] ?? 0) / batch.size : Number.NaN;
  const simAtLeast = batch ? batch.samples.filter((v) => v >= k).length / batch.size : Number.NaN;

  const failK = n - k;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:grid-cols-3">
        <SliderField
          label="产品数量 n"
          value={n}
          min={1}
          max={100}
          step={1}
          format={(v) => `${v} 件`}
          onChange={(value) => {
            setN(value);
            resetBatch();
          }}
        />
        <div className="space-y-2">
          <SliderField
            label="单件合格率 p"
            value={percent}
            min={0}
            max={100}
            step={1}
            format={(v) => `${v}%`}
            onChange={(value) => {
              setPercent(value);
              resetBatch();
            }}
          />
          <div className="flex flex-wrap gap-1.5">
            {[50, 80, 90, 95, 99].map((preset) => (
              <Chip
                key={preset}
                active={percent === preset}
                onClick={() => {
                  setPercent(preset);
                  resetBatch();
                }}
              >
                {preset}%
              </Chip>
            ))}
          </div>
        </div>
        <SliderField
          label="合格数量 k（也可以点击柱子选择）"
          value={k}
          min={0}
          max={n}
          step={1}
          format={(v) => `${v} 件`}
          onChange={setK}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
        <StatCard label={`恰好 ${k} 件合格  P(X=${k})`} value={fmtProb(pk, 6)} tone="blue" hint={fmtProbPercent(pk, 3)} />
        <StatCard label={`至少 ${k} 件合格  P(X≥${k})`} value={fmtProb(atLeast, 6)} tone="green" hint={fmtProbPercent(atLeast, 3)} />
        <StatCard label={`不超过 ${k} 件合格  P(X≤${k})`} value={fmtProb(atMost, 6)} tone="orange" hint={fmtProbPercent(atMost, 3)} />
        <StatCard
          label="不合格件数最可能是"
          value={model.failModes.length > 0 ? `${model.failModes.join(" 或 ")} 件` : "—"}
          tone="red"
          hint={model.failModes.length === 1 ? "概率最大的不合格件数" : "两个取值概率相同"}
        />
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">
          二项分布概率柱状图 B({n}, {pStr})：点击柱子选择 k，浅蓝色区域表示“至少 {k} 件合格”
        </p>
        <DistChart
          labels={labels}
          theory={theory}
          simulated={simulatedFreq}
          selectedIndex={selectedIndex}
          onSelect={(index) => setK(lo + index)}
          highlight={(i) => lo + i >= k}
          showValues={labels.length <= 12}
          referenceIndex={mean >= lo && mean <= hi ? Math.round(mean) - lo : null}
          referenceLabel={`E(X)=${fmtNum(mean, 2)}`}
          xTitle="合格数量 k"
          ariaLabel={`二项分布 B(${n}, ${pStr}) 的概率柱状图`}
        />
        <SumCheck total={check.total} ok={check.ok} label={`全部 ${n + 1} 个取值的概率总和`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-sm font-semibold text-[#0F172A]">恰好 {k} 件合格的计算过程</p>
          <div className="overflow-x-auto text-sm">
            <BlockMath math={`P(X=k)=C_{n}^{k}\\,p^{k}(1-p)^{n-k}`} />
            <BlockMath math={`P(X=${k})=C_{${n}}^{${k}}\\times${pStr}^{${k}}\\times${qStr}^{${n - k}}`} />
            <BlockMath math={`C_{${n}}^{${k}}=\\dfrac{${n}!}{${k}!\\,${n - k}!}=${texBig(comb)}`} />
            <BlockMath math={`P(X=${k})\\approx${texProb(pk)}`} />
          </div>
          <p className="text-xs leading-5 text-[#64748B]">
            组合数是在 {n} 件中选出 {k} 件合格产品的方式数；{k} 件合格、{failK} 件不合格的每一种排列概率都是{" "}
            {pStr}^{k} × {qStr}^{failK}。计算时使用对数，大数不会溢出。
          </p>
        </div>

        <div className="min-w-0 space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-sm font-semibold text-[#0F172A]">期望、方差与标准差</p>
          <div className="overflow-x-auto text-sm">
            <BlockMath math={`E(X)=np=${n}\\times${pStr}=${fmtNum(mean, 4)}`} />
            <BlockMath math={`D(X)=np(1-p)=${n}\\times${pStr}\\times${qStr}=${fmtNum(variance, 4)}`} />
            <BlockMath math={`\\sigma=\\sqrt{np(1-p)}=\\sqrt{${fmtNum(variance, 4)}}=${fmtNum(sd, 4)}`} />
          </div>
          <p className="text-xs leading-5 text-[#64748B]">
            平均每批 {n} 件中约有 {fmtNum(mean, 2)} 件合格，实际合格数通常在 E(X) ± σ，即 {fmtNum(mean - sd, 2)} 到{" "}
            {fmtNum(mean + sd, 2)} 之间波动。
          </p>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <p className="text-sm font-semibold text-[#0F172A]">批量模拟：生产很多批，每批 {n} 件，统计每批的合格数</p>
        <div className="flex flex-wrap gap-2">
          {BATCH_SIZES.map((size) => (
            <ActionButton key={size} variant="primary" onClick={() => runBatch(size)}>
              <Shuffle className="h-4 w-4" />
              模拟 {size.toLocaleString("en-US")} 批
            </ActionButton>
          ))}
          <ActionButton onClick={resetBatch}>
            <RotateCcw className="h-4 w-4" />
            清空模拟
          </ActionButton>
        </div>

        {batch ? (
          <div className="space-y-3" aria-live="polite">
            <p className="text-xs leading-5 text-[#64748B]">
              蓝色柱是由公式精确计算的理论概率，橙色柱是这 {batch.size.toLocaleString("en-US")} 批的实际频率，两者分开显示。
              批数越多，橙色柱越接近蓝色柱。
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label={`P(X=${k})：理论 / 模拟`} value={`${fmtProb(pk, 4)} / ${fmtProb(simAtK, 4)}`} tone="blue" />
              <StatCard label={`P(X≥${k})：理论 / 模拟`} value={`${fmtProb(atLeast, 4)} / ${fmtProb(simAtLeast, 4)}`} tone="green" />
              <StatCard label="平均合格数：理论 / 模拟" value={`${fmtNum(mean, 3)} / ${fmtNum(simMean, 3)}`} tone="orange" />
              <StatCard label="方差：理论 / 模拟" value={`${fmtNum(variance, 3)} / ${fmtNum(simVar, 3)}`} tone="slate" />
            </div>
            <div className="max-h-64 overflow-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="sticky top-0 bg-[#F1F5F9] text-xs text-[#475569]">
                  <tr>
                    <th className="px-3 py-2">合格数 k</th>
                    <th className="px-3 py-2">理论概率</th>
                    <th className="px-3 py-2">模拟批数</th>
                    <th className="px-3 py-2">模拟频率</th>
                    <th className="px-3 py-2">频率 − 概率</th>
                  </tr>
                </thead>
                <tbody>
                  {theory.map((t, i) => {
                    const count = batch.counts[lo + i] ?? 0;
                    const freq = count / batch.size;
                    const diff = freq - t;
                    return (
                      <tr key={lo + i} className={lo + i === k ? "bg-[#EFF6FF] font-semibold" : "odd:bg-white even:bg-[#F8FAFC]"}>
                        <td className="px-3 py-1.5 tabular-nums">{lo + i}</td>
                        <td className="px-3 py-1.5 tabular-nums">{fmtProb(t, 4)}</td>
                        <td className="px-3 py-1.5 tabular-nums">{count}</td>
                        <td className="px-3 py-1.5 tabular-nums">{fmtProb(freq, 4)}</td>
                        <td className="px-3 py-1.5 tabular-nums">
                          {diff >= 0 ? "+" : "−"}
                          {fmtProb(Math.abs(diff), 4)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <PlaceholderBox>点击上面的“模拟 100 / 1000 / 10000 批”，比较理论概率与模拟频率。</PlaceholderBox>
        )}
      </div>

      <Notice>
        使用二项分布的前提：① 每件产品只有合格 / 不合格两种结果；② 各件产品的检测结果相互独立；③ 每件产品的合格率 p 保持不变；④ 检测件数 n 固定。
      </Notice>
    </div>
  );
}
