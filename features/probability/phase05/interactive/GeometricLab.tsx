"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FastForward, Play, RotateCcw, Shuffle } from "lucide-react";
import { SliderField } from "../../phase03/components/SliderField";
import { DistChart } from "../charts/DistChart";
import {
  fmtNum,
  fmtProb,
  geometricMean,
  geometricPmf,
  geometricSurvival,
  geometricVariance,
  sampleGeometric,
  sampleMean,
  sampleVariance,
} from "../utils/discrete";
import { ActionButton, Chip, Notice, PlaceholderBox, StatCard } from "./ui";

const BATCH_OPTIONS = [10, 100, 1000, 10000] as const;
const CELL_LIMIT = 80;
const COMPARE_P = [90, 50, 25, 10, 5, 1] as const;

interface Trial {
  total: number;
  shown: number;
}

/** 第 27 课：首次成功检测器 */
export function GeometricLab() {
  const [percent, setPercent] = useState(90);
  const [rounds, setRounds] = useState<number>(1000);
  const [waits, setWaits] = useState<number[]>([]);
  const [trial, setTrial] = useState<Trial | null>(null);
  const timerRef = useRef<number | null>(null);
  const finishRef = useRef<(() => void) | null>(null);

  const p = percent / 100;

  function stopTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    finishRef.current = null;
  }

  useEffect(() => stopTimer, []);

  function resetAll() {
    stopTimer();
    setTrial(null);
    setWaits([]);
  }

  /** 逐次检测一轮：每隔一小段时间检测一件，直到第一次成功就停止 */
  function startAnimated() {
    stopTimer();
    const total = sampleGeometric(p);
    let shown = 0;
    setTrial({ total, shown: 0 });
    const finish = () => {
      stopTimer();
      setTrial({ total, shown: total });
      setWaits((prev) => [...prev, total]);
    };
    finishRef.current = finish;
    const tick = total > 40 ? 40 : 350;
    timerRef.current = window.setInterval(() => {
      shown += 1;
      if (shown >= total) {
        finish();
      } else {
        setTrial({ total, shown });
      }
    }, tick);
  }

  function skipAnimation() {
    finishRef.current?.();
  }

  function runBatch() {
    const added: number[] = [];
    for (let i = 0; i < rounds; i += 1) {
      added.push(sampleGeometric(p));
    }
    setWaits((prev) => [...prev, ...added]);
  }

  const running = trial !== null && trial.shown < trial.total;
  const kMax = useMemo(() => {
    if (p >= 1) {
      return 6;
    }
    const needed = Math.ceil(Math.log(0.01) / Math.log(1 - p));
    return Math.min(20, Math.max(6, needed));
  }, [p]);

  const labels = [...Array.from({ length: kMax }, (_, i) => String(i + 1)), `>${kMax}`];
  const theory = [
    ...Array.from({ length: kMax }, (_, i) => geometricPmf(p, i + 1)),
    geometricSurvival(p, kMax),
  ];
  const total = waits.length;
  const simulated = total
    ? labels.map((_, i) => {
        if (i < kMax) {
          return waits.filter((w) => w === i + 1).length / total;
        }
        return waits.filter((w) => w > kMax).length / total;
      })
    : undefined;

  const theoryMean = geometricMean(p);
  const theoryVar = geometricVariance(p);
  const actualMean = sampleMean(waits);
  const actualVar = sampleVariance(waits);
  const maxWait = total ? Math.max(...waits) : Number.NaN;

  const cells = trial ? Math.min(trial.shown, CELL_LIMIT) : 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:grid-cols-2">
        <div className="space-y-2">
          <SliderField
            label="第一步：设置每次检测的成功（合格）概率 p"
            value={percent}
            min={1}
            max={100}
            step={1}
            format={(v) => `${v}%`}
            onChange={(value) => {
              setPercent(value);
              resetAll();
            }}
            hint={`理论：第一次就成功的概率 P(X=1)=${fmtProb(p, 2)}；平均需要检测 1/p = ${fmtNum(theoryMean, 2)} 次`}
          />
          <div className="flex flex-wrap gap-1.5">
            {[90, 50, 25, 10, 5].map((preset) => (
              <Chip
                key={preset}
                active={percent === preset}
                onClick={() => {
                  setPercent(preset);
                  resetAll();
                }}
              >
                {preset}%
              </Chip>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-[#475569]">第二步：设置批量模拟的轮数（每一轮：检测到第一次成功为止）</p>
          <div className="flex flex-wrap gap-1.5">
            {BATCH_OPTIONS.map((count) => (
              <Chip key={count} active={rounds === count} onClick={() => setRounds(count)}>
                {count.toLocaleString("en-US")} 轮
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={startAnimated} disabled={running}>
              <Play className="h-4 w-4" />
              开始检测（逐次演示 1 轮）
            </ActionButton>
            {running ? (
              <ActionButton onClick={skipAnimation}>
                <FastForward className="h-4 w-4" />
                立即完成
              </ActionButton>
            ) : null}
            <ActionButton variant="primary" onClick={runBatch} disabled={running}>
              <Shuffle className="h-4 w-4" />
              批量模拟 {rounds.toLocaleString("en-US")} 轮
            </ActionButton>
            <ActionButton onClick={resetAll}>
              <RotateCcw className="h-4 w-4" />
              清空
            </ActionButton>
          </div>
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3" aria-live="polite">
        <p className="text-sm font-semibold text-[#0F172A]">
          逐次检测（绿色 ✓ = 合格，红色 ✗ = 不合格）：第一次成功时当前轮立即停止
        </p>
        {trial ? (
          <>
            <div className="flex flex-wrap gap-1.5" role="img" aria-label="逐次检测结果">
              {Array.from({ length: cells }, (_, i) => {
                const success = i === trial.total - 1;
                return (
                  <span
                    key={i}
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-sm font-bold text-white ${
                      success ? "bg-[#22C55E]" : "bg-[#EF4444]"
                    }`}
                  >
                    {success ? "✓" : "✗"}
                  </span>
                );
              })}
              {running ? <span className="inline-flex h-7 w-7 animate-pulse items-center justify-center rounded-md bg-[#E2E8F0] text-sm text-[#64748B]">?</span> : null}
            </div>
            <p className="text-sm leading-7 text-[#334155]">
              已检测 {trial.shown} 次，
              {running
                ? `前 ${trial.shown} 次全部不合格，继续检测……`
                : `第 ${trial.total} 次首次检测到合格产品，本轮停止。前 ${trial.total - 1} 次连续失败，第 ${trial.total} 次成功。`}
              {trial.shown > CELL_LIMIT ? `（仅显示前 ${CELL_LIMIT} 次）` : ""}
            </p>
          </>
        ) : (
          <PlaceholderBox>点击“开始检测”，观察一轮检测直到出现第一件合格产品。</PlaceholderBox>
        )}
      </div>

      {total > 0 ? (
        <div className="space-y-4" aria-live="polite">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="已完成的轮数" value={total.toLocaleString("en-US")} tone="slate" hint={`最长一轮检测了 ${maxWait} 次`} />
            <StatCard label="理论平均等待次数 E(X)=1/p" value={fmtNum(theoryMean, 3)} tone="green" />
            <StatCard label="实际平均等待次数" value={fmtNum(actualMean, 3)} tone="blue" hint={`差 ${fmtNum(Math.abs(actualMean - theoryMean), 3)}`} />
            <StatCard label="方差：理论 / 实际" value={`${fmtNum(theoryVar, 3)} / ${fmtNum(actualVar, 3)}`} tone="orange" />
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">首次成功出现在第几次检测？（蓝色=理论概率，橙色=实际频率）</p>
            <DistChart
              labels={labels}
              theory={theory}
              simulated={simulated}
              showValues={false}
              xTitle="首次成功的检测次数 k"
              ariaLabel="几何分布：首次成功检测次数的理论概率与实际频率"
              referenceIndex={theoryMean <= kMax ? Math.round(theoryMean) - 1 : null}
              referenceLabel={`E(X)=${fmtNum(theoryMean, 2)}`}
            />
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead className="bg-[#F1F5F9] text-xs text-[#475569]">
                <tr>
                  <th className="px-3 py-2">首次成功次数 k</th>
                  <th className="px-3 py-2">理论概率 (1−p)^(k−1)·p</th>
                  <th className="px-3 py-2">出现轮数</th>
                  <th className="px-3 py-2">实际频率</th>
                </tr>
              </thead>
              <tbody>
                {labels.slice(0, Math.min(labels.length, 8)).map((label, i) => (
                  <tr key={label} className="odd:bg-white even:bg-[#F8FAFC]">
                    <td className="px-3 py-1.5 tabular-nums">{label}</td>
                    <td className="px-3 py-1.5 tabular-nums">{fmtProb(theory[i], 4)}</td>
                    <td className="px-3 py-1.5 tabular-nums">{Math.round((simulated?.[i] ?? 0) * total)}</td>
                    <td className="px-3 py-1.5 tabular-nums">{fmtProb(simulated?.[i] ?? 0, 4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <PlaceholderBox>完成至少一轮检测后，这里会显示统计分布，并对比理论概率与实际频率。</PlaceholderBox>
      )}

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <p className="text-sm font-semibold text-[#0F172A]">为什么成功概率越低，平均等待次数越长？</p>
        <p className="text-sm leading-7 text-[#475569]">
          每次检测成功的机会只有 p，平均每检测 1/p 次才会出现一次成功。p 越小，成功越稀少，等待就越久。
        </p>
        <ul className="space-y-2">
          {COMPARE_P.map((pc) => {
            const mean = geometricMean(pc / 100);
            const width = Math.min(100, (mean / 100) * 100);
            const current = pc === percent;
            return (
              <li key={pc} className="grid grid-cols-[3.5rem_1fr_6rem] items-center gap-2 text-sm">
                <span className={`font-semibold tabular-nums ${current ? "text-[#2563EB]" : "text-[#475569]"}`}>p={pc}%</span>
                <span className="h-4 overflow-hidden rounded-full bg-[#E2E8F0]">
                  <span
                    className={`block h-full rounded-full ${current ? "bg-[#2563EB]" : "bg-[#93C5FD]"}`}
                    style={{ width: `${Math.max(width, 1.5)}%` }}
                  />
                </span>
                <span className="text-right tabular-nums text-[#0F172A]">平均 {fmtNum(mean, 2)} 次</span>
              </li>
            );
          })}
        </ul>
      </div>

      <Notice>
        几何分布的前提：每次检测相互独立、成功概率都是同一个 p、每次只有成功 / 失败两种结果；X 是“首次成功时已经检测的总次数”，取值为 1, 2, 3, …（没有上限）。
      </Notice>
    </div>
  );
}
