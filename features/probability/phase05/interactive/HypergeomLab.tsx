"use client";

import "katex/dist/katex.min.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { BlockMath } from "react-katex";
import { FastForward, Play, RotateCcw, Shuffle } from "lucide-react";
import { SliderField } from "../../phase03/components/SliderField";
import { DistChart } from "../charts/DistChart";
import {
  chooseBig,
  drawWithoutReplacement,
  fmtNum,
  fmtProb,
  hyperSupport,
  hypergeomMean,
  hypergeomPmfArray,
  hypergeomVariance,
  modesOfArray,
  pmfTotal,
  sampleHypergeom,
  sampleWithReplacement,
  tailOfArray,
  tally,
  texBig,
  texProb,
  withReplacementPmfArray,
} from "../utils/discrete";
import { ActionButton, Chip, Notice, PlaceholderBox, StatCard, SumCheck } from "./ui";

const BATCH_OPTIONS = [100, 1000, 10000] as const;

interface Draw {
  order: number[];
  shown: number;
}

interface Batch {
  size: number;
  without: number[];
  withRep: number[];
}

/** 第 28 课：工厂抽样检测实验室 */
export function HypergeomLab() {
  const [N, setN] = useState(100);
  const [KRaw, setK] = useState(10);
  const [nRaw, setNs] = useState(10);
  const [kSel, setKSel] = useState(1);
  const [draw, setDraw] = useState<Draw | null>(null);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [batchSize, setBatchSize] = useState<number>(1000);
  const timerRef = useRef<number | null>(null);

  const K = Math.min(KRaw, N);
  const n = Math.min(Math.max(1, nRaw), N);
  const params = useMemo(() => ({ N, K, n }), [N, K, n]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    },
    [],
  );

  function stopTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function clearResults() {
    stopTimer();
    setDraw(null);
    setBatch(null);
  }

  const model = useMemo(() => {
    const without = hypergeomPmfArray(params);
    const withRep = withReplacementPmfArray(params);
    const [lo, hi] = hyperSupport(params);
    return { without, withRep, lo, hi, check: pmfTotal(without), checkRep: pmfTotal(withRep) };
  }, [params]);

  const { without, withRep, lo, hi } = model;
  const kk = Math.min(Math.max(0, kSel), n);
  const pk = without[kk] ?? 0;
  const pkRep = withRep[kk] ?? 0;
  const atLeastOne = tailOfArray(without, 1);
  const atLeastOneRep = tailOfArray(withRep, 1);
  const mean = hypergeomMean(params);
  const variance = hypergeomVariance(params);
  const varianceRep = n * (K / N) * (1 - K / N);
  const modes = modesOfArray(without);

  // 100 件产品的展示：不合格品均匀分布在总体中（只是展示位置，不影响概率）
  const defective = (i: number) => Math.floor(((i + 1) * K) / N) > Math.floor((i * K) / N);

  function startDraw() {
    stopTimer();
    const order = drawWithoutReplacement(N, n);
    let shown = 0;
    setDraw({ order, shown: 0 });
    const tick = n > 40 ? 60 : 380;
    timerRef.current = window.setInterval(() => {
      shown += 1;
      setDraw({ order, shown });
      if (shown >= order.length) {
        stopTimer();
      }
    }, tick);
  }

  function finishDraw() {
    stopTimer();
    setDraw((prev) => (prev ? { ...prev, shown: prev.order.length } : prev));
  }

  function runBatch() {
    const a: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < batchSize; i += 1) {
      a.push(sampleHypergeom(params));
      b.push(sampleWithReplacement(params));
    }
    setBatch({ size: batchSize, without: tally(a, n), withRep: tally(b, n) });
  }

  const drawing = draw !== null && draw.shown < draw.order.length;
  const drawnSet = new Set(draw ? draw.order.slice(0, draw.shown) : []);
  const hits = draw ? draw.order.slice(0, draw.shown).filter(defective).length : 0;
  const remainBefore = draw ? N - draw.shown : N;
  const remainDefective = K - hits;
  const lastIndex = draw && draw.shown > 0 ? draw.order[draw.shown - 1] : null;

  const labels = Array.from({ length: n + 1 }, (_, i) => String(i));
  const simWithout = batch ? batch.without.map((c) => c / batch.size) : undefined;
  const selectedInRange = kk >= lo && kk <= hi;

  const cNK = chooseBig(K, kk);
  const cRest = chooseBig(N - K, n - kk);
  const cAll = chooseBig(N, n);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:grid-cols-3">
        <SliderField
          label="总体数量 N"
          value={N}
          min={10}
          max={200}
          step={1}
          format={(v) => `${v} 件`}
          onChange={(value) => {
            setN(value);
            clearResults();
          }}
        />
        <SliderField
          label="不合格产品数量 K"
          value={K}
          min={0}
          max={N}
          step={1}
          format={(v) => `${v} 件`}
          onChange={(value) => {
            setK(value);
            clearResults();
          }}
          hint={`合格产品 N−K = ${N - K} 件`}
        />
        <SliderField
          label="抽样数量 n"
          value={n}
          min={1}
          max={N}
          step={1}
          format={(v) => `${v} 件`}
          onChange={(value) => {
            setNs(value);
            clearResults();
          }}
        />
        <div className="flex flex-wrap gap-2 md:col-span-3">
          <Chip
            active={N === 100 && K === 10 && n === 10}
            onClick={() => {
              setN(100);
              setK(10);
              setNs(10);
              clearResults();
            }}
          >
            课程场景 N=100, K=10, n=10
          </Chip>
          <Chip
            active={N === 200 && K === 20 && n === 20}
            onClick={() => {
              setN(200);
              setK(20);
              setNs(20);
              clearResults();
            }}
          >
            200 件抽 20 件
          </Chip>
          <Chip
            active={N === 20 && K === 8 && n === 10}
            onClick={() => {
              setN(20);
              setK(8);
              setNs(10);
              clearResults();
            }}
          >
            小总体 N=20, K=8, n=10
          </Chip>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">
            总体：<span className="text-[#166534]">绿色 = 合格 {N - K} 件</span>，
            <span className="text-[#991B1B]">红色 = 不合格 {K} 件</span>（抽中的产品被移出总体，留下空位）
          </p>
          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={startDraw} disabled={drawing}>
              <Play className="h-4 w-4" />
              开始抽样
            </ActionButton>
            {drawing ? (
              <ActionButton onClick={finishDraw}>
                <FastForward className="h-4 w-4" />
                立即完成
              </ActionButton>
            ) : null}
            <ActionButton onClick={clearResults}>
              <RotateCcw className="h-4 w-4" />
              重置
            </ActionButton>
          </div>
        </div>

        <div className="flex flex-wrap gap-1" role="img" aria-label={`总体 ${N} 件产品，其中不合格 ${K} 件`}>
          {Array.from({ length: N }, (_, i) => {
            const removed = drawnSet.has(i);
            const bad = defective(i);
            return (
              <span
                key={i}
                className={`h-4 w-4 rounded-full border-2 transition ${
                  removed
                    ? "border-dashed border-[#CBD5E1] bg-transparent"
                    : bad
                      ? "border-[#EF4444] bg-[#EF4444]"
                      : "border-[#22C55E] bg-[#22C55E]"
                } ${lastIndex === i ? "ring-2 ring-[#2563EB] ring-offset-1" : ""}`}
              />
            );
          })}
        </div>

        {draw ? (
          <div className="space-y-2" aria-live="polite">
            <p className="text-sm font-semibold text-[#0F172A]">已抽出的产品（按抽取顺序）</p>
            <div className="flex flex-wrap gap-1">
              {draw.order.slice(0, draw.shown).map((index, order) => (
                <span
                  key={order}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white ${
                    defective(index) ? "bg-[#EF4444]" : "bg-[#22C55E]"
                  }`}
                >
                  {order + 1}
                </span>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <StatCard label="已抽取 / 计划抽取" value={`${draw.shown} / ${n}`} tone="slate" />
              <StatCard label="抽中的不合格数量" value={hits} tone="red" />
              <StatCard
                label={drawing ? "下一件抽到不合格品的概率" : "最终抽到的不合格数量 X"}
                value={
                  drawing ? `${remainDefective}/${remainBefore} = ${fmtProb(remainDefective / remainBefore, 4)}` : `X = ${hits}`
                }
                tone="blue"
                hint={drawing ? "总体变了，所以概率每次都在变（不独立）" : `理论上 P(X=${hits})=${fmtProb(without[hits] ?? 0, 4)}`}
              />
            </div>
          </div>
        ) : (
          <PlaceholderBox>点击“开始抽样”，逐个抽取产品。抽中的产品会从总体中移除，剩余产品的不合格比例随之改变。</PlaceholderBox>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
        <StatCard label={`恰好 ${kk} 件不合格  P(X=${kk})`} value={fmtProb(pk, 6)} tone="blue" />
        <StatCard label="至少 1 件不合格  P(X≥1)" value={fmtProb(atLeastOne, 6)} tone="red" hint={`= 1 − P(X=0) = 1 − ${fmtProb(without[0] ?? 0, 6)}`} />
        <StatCard label="期望 E(X)=nK/N" value={fmtNum(mean, 4)} tone="green" />
        <StatCard
          label="最可能的不合格件数"
          value={modes.length > 0 ? `${modes.join(" 或 ")} 件` : "—"}
          tone="orange"
          hint={`取值范围 ${lo} ~ ${hi}`}
        />
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">超几何分布概率柱状图（点击柱子选择 k）</p>
          <div className="w-full max-w-xs">
            <SliderField label="选中的不合格数量 k" value={kk} min={0} max={n} step={1} format={(v) => `${v} 件`} onChange={setKSel} />
          </div>
        </div>
        <DistChart
          labels={labels}
          theory={without}
          simulated={simWithout}
          theoryName="理论概率（不放回，超几何）"
          simulatedName={batch ? `模拟频率（${batch.size.toLocaleString("en-US")} 次）` : "模拟频率"}
          selectedIndex={kk}
          onSelect={setKSel}
          showValues={n <= 12}
          xTitle="抽到的不合格数量 k"
          ariaLabel="超几何分布概率柱状图"
        />
        <SumCheck total={model.check.total} ok={model.check.ok} label={`全部 ${n + 1} 个取值的概率总和`} />
      </div>

      <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <p className="text-sm font-semibold text-[#0F172A]">恰好 {kk} 件不合格的组合数计算过程</p>
        {selectedInRange ? (
          <div className="overflow-x-auto text-sm">
            <BlockMath math={`P(X=k)=\\dfrac{C_{K}^{k}\\,C_{N-K}^{n-k}}{C_{N}^{n}}`} />
            <BlockMath
              math={`P(X=${kk})=\\dfrac{C_{${K}}^{${kk}}\\,C_{${N - K}}^{${n - kk}}}{C_{${N}}^{${n}}}=\\dfrac{${texBig(cNK)}\\times${texBig(cRest)}}{${texBig(cAll)}}\\approx${texProb(pk)}`}
            />
          </div>
        ) : (
          <p className="text-sm leading-7 text-[#B91C1C]">
            k = {kk} 不在可能的取值范围 {lo} ~ {hi} 内（不能抽到超过 {K} 件不合格品，也不能抽到超过 {N - K} 件合格品），所以 P(X={kk}) = 0。
          </p>
        )}
        <p className="text-xs leading-5 text-[#64748B]">
          分母 C({N},{n}) 是从 {N} 件产品中抽 {n} 件的所有可能；分子 = 从 {K} 件不合格品中选 {kk} 件 × 从 {N - K} 件合格品中选 {n - kk} 件。
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <p className="text-sm font-semibold text-[#0F172A]">对比实验：不放回抽样 vs 有放回抽样（同样的 N、K、n）</p>
        <p className="text-sm leading-7 text-[#475569]">
          有放回抽样时，每次抽到不合格品的概率始终是 K/N = {fmtNum(K / N, 4)}，各次独立，服从二项分布 B({n}, {fmtNum(K / N, 4)})；
          不放回抽样服从超几何分布。
        </p>
        <DistChart
          labels={labels}
          theory={without}
          simulated={withRep}
          theoryName="不放回（超几何）"
          simulatedName="有放回（二项）"
          showValues={false}
          xTitle="抽到的不合格数量 k"
          ariaLabel="不放回抽样与有放回抽样的理论概率对比"
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label={`P(X=${kk})：不放回 / 有放回`} value={`${fmtProb(pk, 4)} / ${fmtProb(pkRep, 4)}`} tone="blue" />
          <StatCard label="P(X≥1)：不放回 / 有放回" value={`${fmtProb(atLeastOne, 4)} / ${fmtProb(atLeastOneRep, 4)}`} tone="red" />
          <StatCard
            label="方差：不放回 / 有放回"
            value={`${fmtNum(variance, 4)} / ${fmtNum(varianceRep, 4)}`}
            tone="orange"
            hint={`期望相同 = ${fmtNum(mean, 3)}；方差差一个修正因子 (N−n)/(N−1) = ${N > 1 ? fmtNum((N - n) / (N - 1), 4) : "—"}`}
          />
        </div>
        <div className="max-h-60 overflow-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="sticky top-0 bg-[#F1F5F9] text-xs text-[#475569]">
              <tr>
                <th className="px-3 py-2">不合格数 k</th>
                <th className="px-3 py-2">不放回（理论）</th>
                <th className="px-3 py-2">有放回（理论）</th>
                <th className="px-3 py-2">差（不放回 − 有放回）</th>
              </tr>
            </thead>
            <tbody>
              {without.map((value, i) => {
                const diff = value - (withRep[i] ?? 0);
                return (
                  <tr key={i} className={i === kk ? "bg-[#EFF6FF] font-semibold" : "odd:bg-white even:bg-[#F8FAFC]"}>
                    <td className="px-3 py-1.5 tabular-nums">{i}</td>
                    <td className="px-3 py-1.5 tabular-nums">{fmtProb(value, 5)}</td>
                    <td className="px-3 py-1.5 tabular-nums">{fmtProb(withRep[i] ?? 0, 5)}</td>
                    <td className="px-3 py-1.5 tabular-nums">
                      {diff >= 0 ? "+" : "−"}
                      {fmtProb(Math.abs(diff), 5)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <SumCheck total={model.checkRep.total} ok={model.checkRep.ok} label="有放回（二项）概率总和" />

        <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
          <p className="text-sm font-semibold text-[#0F172A]">批量模拟：两种抽样各做若干次，比较频率</p>
          <div className="flex flex-wrap gap-2">
            {BATCH_OPTIONS.map((size) => (
              <Chip key={size} active={batchSize === size} onClick={() => setBatchSize(size)}>
                {size.toLocaleString("en-US")} 次
              </Chip>
            ))}
            <ActionButton variant="primary" onClick={runBatch}>
              <Shuffle className="h-4 w-4" />
              开始模拟
            </ActionButton>
          </div>
          {batch ? (
            <div className="grid gap-3 sm:grid-cols-3" aria-live="polite">
              <StatCard
                label="P(X≥1)：不放回 理论 / 模拟"
                value={`${fmtProb(atLeastOne, 4)} / ${fmtProb(batch.without.slice(1).reduce((a, c) => a + c, 0) / batch.size, 4)}`}
                tone="blue"
              />
              <StatCard
                label="P(X≥1)：有放回 理论 / 模拟"
                value={`${fmtProb(atLeastOneRep, 4)} / ${fmtProb(batch.withRep.slice(1).reduce((a, c) => a + c, 0) / batch.size, 4)}`}
                tone="orange"
              />
              <StatCard
                label={`P(X=${kk})：不放回 / 有放回 模拟频率`}
                value={`${fmtProb((batch.without[kk] ?? 0) / batch.size, 4)} / ${fmtProb((batch.withRep[kk] ?? 0) / batch.size, 4)}`}
                tone="slate"
              />
            </div>
          ) : null}
        </div>
      </div>

      <Notice tone="orange">
        不放回抽样时，每抽走一件产品，总体的组成就变了，各次抽取不是独立的，不能直接用二项分布。总体 N 远大于抽样数 n 时，两者很接近（试试 N=200、n=5）。
      </Notice>
    </div>
  );
}
