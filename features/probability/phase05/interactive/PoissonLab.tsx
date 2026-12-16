"use client";

import "katex/dist/katex.min.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { BlockMath } from "react-katex";
import { FastForward, Play, RotateCcw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SliderField } from "../../phase03/components/SliderField";
import { DistChart } from "../charts/DistChart";
import {
  countPerInterval,
  fmtNum,
  fmtProb,
  pmfTotal,
  poissonMean,
  poissonPmf,
  poissonPmfArray,
  poissonVariance,
  sampleMean,
  sampleVariance,
  scaleLambda,
  simulatePoissonProcess,
  tally,
  visibleRange,
} from "../utils/discrete";
import { ActionButton, Chip, Notice, PlaceholderBox, StatCard, SumCheck } from "./ui";

const INTERVALS = [
  { minutes: 15, label: "15 分钟" },
  { minutes: 30, label: "30 分钟" },
  { minutes: 60, label: "1 小时" },
  { minutes: 480, label: "8 小时" },
] as const;

interface Run {
  events: number[];
  rate: number;
  hours: number;
}

/** 第 29 课：维修请求模拟器 */
export function PoissonLab() {
  const [rate, setRate] = useState(4);
  const [minutes, setMinutes] = useState<number>(60);
  const [hours, setHours] = useState(48);
  const [run, setRun] = useState<Run | null>(null);
  const [now, setNow] = useState(0);
  const timerRef = useRef<number | null>(null);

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

  function reset() {
    stopTimer();
    setRun(null);
    setNow(0);
  }

  function start() {
    stopTimer();
    const events = simulatePoissonProcess(rate, hours);
    setRun({ events, rate, hours });
    setNow(0);
    let t = 0;
    const step = Math.max(0.25, hours / 80);
    timerRef.current = window.setInterval(() => {
      t = Math.min(hours, t + step);
      setNow(t);
      if (t >= hours) {
        stopTimer();
      }
    }, 120);
  }

  function finish() {
    stopTimer();
    if (run) {
      setNow(run.hours);
    }
  }

  const width = minutes / 60;
  const lambdaW = scaleLambda(rate, minutes);
  const playing = run !== null && now < run.hours;
  const tNow = run ? Math.min(now, run.hours) : 0;
  const intervalsDone = run ? Math.floor(tNow / width + 1e-9) : 0;

  const theory = useMemo(() => {
    const pmf = poissonPmfArray(lambdaW);
    const [lo, hi] = visibleRange(pmf, 1e-4);
    return { pmf, lo, hi, check: pmfTotal(pmf) };
  }, [lambdaW]);

  const counts = useMemo(
    () => (run ? countPerInterval(run.events, width, intervalsDone) : []),
    [run, width, intervalsDone],
  );

  const { lo, hi } = theory;
  const labels = Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i));
  const maxCount = counts.length ? Math.max(...counts) : 0;
  const freq = useMemo(() => tally(counts, Math.max(hi, maxCount)), [counts, hi, maxCount]);
  const simulated = counts.length ? labels.map((_, i) => (freq[lo + i] ?? 0) / counts.length) : undefined;

  const actualMean = sampleMean(counts);
  const actualVar = sampleVariance(counts);
  const totalEvents = run ? run.events.filter((t) => t <= tNow).length : 0;

  // 时间轴：显示以当前时刻为终点的一个窗口
  const windowHours = run ? Math.min(run.hours, minutes === 480 ? 48 : 24) : 24;
  const windowStartAligned = run && tNow > windowHours ? tNow - windowHours : 0;
  const windowEnd = windowStartAligned + windowHours;
  const visibleEvents = run
    ? run.events.filter((t) => t >= windowStartAligned && t <= Math.min(tNow, windowEnd))
    : [];
  const boundaries: number[] = [];
  for (let b = Math.ceil(windowStartAligned / width) * width; b <= windowEnd + 1e-9; b += width) {
    boundaries.push(b);
  }
  const x = (t: number) => ((t - windowStartAligned) / windowHours) * 1000;

  // 每个区间的请求数量柱图：最近的最多 48 个区间
  const barStart = Math.max(0, counts.length - 48);
  const barData = counts.slice(barStart).map((value, i) => ({ label: String(barStart + i + 1), value }));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:grid-cols-2">
        <div className="space-y-2">
          <SliderField
            label="平均每小时请求数量 λ（每小时）"
            value={rate}
            min={0.5}
            max={30}
            step={0.5}
            format={(v) => `${v} 个/小时`}
            onChange={(value) => {
              setRate(value);
              reset();
            }}
          />
          <div className="flex flex-wrap gap-1.5">
            {[1, 4, 10].map((preset) => (
              <Chip
                key={preset}
                active={rate === preset}
                onClick={() => {
                  setRate(preset);
                  reset();
                }}
              >
                平均每小时 {preset} 个
              </Chip>
            ))}
          </div>
          <p className="text-xs leading-5 text-[#64748B]">拖动滑块即可自定义 λ。</p>
        </div>

        <div className="space-y-3">
          <SliderField
            label="模拟小时数"
            value={hours}
            min={8}
            max={240}
            step={4}
            format={(v) => `${v} 小时`}
            onChange={(value) => {
              setHours(value);
              reset();
            }}
          />
          <div>
            <p className="mb-1.5 text-sm text-[#475569]">统计时间区间</p>
            <div className="flex flex-wrap gap-1.5">
              {INTERVALS.map((item) => (
                <Chip key={item.minutes} active={minutes === item.minutes} onClick={() => setMinutes(item.minutes)}>
                  {item.label}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
        <p className="text-sm font-semibold text-[#1D4ED8]">时间区间与 λ 的换算</p>
        <div className="overflow-x-auto text-sm">
          <BlockMath math={`\\lambda_{\\text{区间}}=\\lambda_{\\text{每小时}}\\times\\dfrac{${minutes}}{60}=${rate}\\times${fmtNum(minutes / 60, 4)}=${fmtNum(lambdaW, 4)}`} />
        </div>
        <p className="text-sm leading-7 text-[#1E3A8A]">
          平均每小时 {rate} 个请求，那么每 {minutes} 分钟平均有 {fmtNum(lambdaW, 3)} 个请求。区间变长，λ 就按比例变大；
          泊松分布的 λ 永远是“你统计的那个区间”里的平均次数。
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          <ActionButton variant="primary" onClick={start} disabled={playing}>
            <Play className="h-4 w-4" />
            开始模拟
          </ActionButton>
          {playing ? (
            <ActionButton onClick={finish}>
              <FastForward className="h-4 w-4" />
              立即完成
            </ActionButton>
          ) : null}
          <ActionButton onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            清空
          </ActionButton>
        </div>

        {run ? (
          <div className="space-y-3" aria-live="polite">
            <SliderField
              label="当前模拟时间"
              value={tNow}
              min={0}
              max={run.hours}
              step={0.25}
              format={(v) => `第 ${fmtNum(v, 2)} 小时`}
              onChange={(value) => {
                stopTimer();
                setNow(value);
              }}
              hint="拖动可以回看任意时刻的统计结果"
            />
            <div>
              <p className="mb-1 text-sm font-semibold text-[#0F172A]">
                请求时间轴（最近 {windowHours} 小时，每个蓝点是一个维修请求，灰色竖线是 {INTERVALS.find((i) => i.minutes === minutes)?.label} 分段）
              </p>
              <svg viewBox="-20 0 1040 94" className="w-full rounded-lg border border-[#E2E8F0] bg-white" role="img" aria-label="维修请求时间轴">
                {boundaries.map((b) => (
                  <line key={b} x1={x(b)} x2={x(b)} y1={8} y2={58} stroke="#CBD5E1" strokeWidth={1} />
                ))}
                {visibleEvents.map((t, i) => (
                  <rect key={i} x={x(t) - 1.5} y={14} width={3} height={38} rx={1.5} fill="#2563EB" opacity={0.75} />
                ))}
                <line x1={0} x2={1000} y1={58} y2={58} stroke="#94A3B8" />
                {Array.from({ length: Math.floor(windowHours / (windowHours > 24 ? 6 : 2)) + 1 }, (_, i) => {
                  const step = windowHours > 24 ? 6 : 2;
                  const tick = windowStartAligned + i * step;
                  return (
                    <text key={i} x={x(tick)} y={84} fontSize={22} textAnchor="middle" fill="#64748B">
                      {fmtNum(tick, 0)}h
                    </text>
                  );
                })}
                <line x1={x(Math.min(tNow, windowEnd))} x2={x(Math.min(tNow, windowEnd))} y1={4} y2={58} stroke="#16A34A" strokeWidth={2} strokeDasharray="4 3" />
              </svg>
            </div>

            {counts.length > 0 ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <StatCard label="已统计的完整区间数" value={counts.length.toLocaleString("en-US")} tone="slate" hint={`累计请求 ${totalEvents} 个`} />
                  <StatCard label="平均请求数：理论 λ / 实际" value={`${fmtNum(poissonMean(lambdaW), 3)} / ${fmtNum(actualMean, 3)}`} tone="blue" />
                  <StatCard label="方差：理论 λ / 实际" value={`${fmtNum(poissonVariance(lambdaW), 3)} / ${fmtNum(actualVar, 3)}`} tone="orange" />
                  <StatCard label="单个区间最多请求数" value={maxCount} tone="red" />
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                  <p className="mb-1 text-sm font-semibold text-[#0F172A]">
                    每个区间收到的请求数量（最近 {barData.length} 个区间，绿色虚线 = 理论平均 λ）
                  </p>
                  <div role="img" aria-label="每个区间的请求数量柱状图" className="w-full">
                    <ResponsiveContainer width="100%" height={220} initialDimension={{ width: 640, height: 220 }}>
                      <BarChart data={barData} margin={{ top: 12, right: 12, bottom: 22, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="label"
                          interval={barData.length > 16 ? Math.ceil(barData.length / 14) - 1 : 0}
                          tick={{ fontSize: 11, fill: "#475569" }}
                          label={{ value: "区间序号", position: "insideBottom", offset: -12, fontSize: 12, fill: "#64748B" }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} width={32} />
                        <Tooltip formatter={(value) => [String(value), "请求数"]} labelFormatter={(l) => `第 ${l} 个区间`} cursor={{ fill: "#EFF6FF" }} />
                        <ReferenceLine y={lambdaW} stroke="#16A34A" strokeDasharray="6 4" />
                        <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                  <p className="mb-1 text-sm font-semibold text-[#0F172A]">
                    区间请求数的分布：理论概率（蓝，泊松公式）与实际频率（橙，模拟）
                  </p>
                  <DistChart
                    labels={labels}
                    theory={theory.pmf.slice(lo, hi + 1)}
                    simulated={simulated}
                    xTitle="一个区间内的请求数 k"
                    showValues={false}
                    ariaLabel="泊松分布理论概率与模拟频率"
                    referenceIndex={lambdaW >= lo && lambdaW <= hi ? Math.round(lambdaW) - lo : null}
                    referenceLabel={`λ=${fmtNum(lambdaW, 2)}`}
                  />
                  <SumCheck total={theory.check.total} ok={theory.check.ok} label="理论概率总和" />
                </div>
              </>
            ) : (
              <PlaceholderBox>
                模拟时间还没有走完一个完整的 {minutes} 分钟区间，请继续播放或拖动“当前模拟时间”。
              </PlaceholderBox>
            )}
          </div>
        ) : (
          <PlaceholderBox>设置 λ、模拟小时数和统计区间，然后点击“开始模拟”。</PlaceholderBox>
        )}
      </div>

      <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <p className="text-sm font-semibold text-[#0F172A]">当前区间（{minutes} 分钟，λ={fmtNum(lambdaW, 3)}）内的理论概率</p>
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="bg-[#F1F5F9] text-xs text-[#475569]">
              <tr>
                <th className="px-3 py-2">请求数 k</th>
                {[0, 2, 4, 8].map((k) => (
                  <th key={k} className="px-3 py-2 tabular-nums">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-3 py-2 text-[#475569]">P(X=k)</td>
                {[0, 2, 4, 8].map((k) => (
                  <td key={k} className="px-3 py-2 tabular-nums font-semibold text-[#1D4ED8]">
                    {fmtProb(poissonPmf(lambdaW, k), 4)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <Notice tone="orange">
        泊松模型要求：请求相互独立、平均发生率稳定、同一时刻不会同时发生很多个请求。如果白天、夜晚的请求率差别很大，或者一个故障引发一连串请求，就不能直接套用泊松分布。
      </Notice>
    </div>
  );
}
