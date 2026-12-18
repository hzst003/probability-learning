"use client";

import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Shuffle } from "lucide-react";
import { ActionButton, Chip, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { LabeledNum } from "../../phase17/components/NumInput";
import { KindBadge } from "../../phase16/components/LabParts";
import { AXIS_TICK, COLORS, ChartBox, ErrorList, PlaybackBar, SPEEDS, fmtNum, fmtPercent, usePlayback } from "../components/LabKit";
import {
  UNIT_LABEL,
  countsPerWindow,
  exponentialPdf,
  factorial,
  interArrivalGaps,
  meanCount,
  poissonPmf,
  poissonUpper,
  repeatedCounts,
  simulateArrivals,
  toMinutes,
  validatePoissonParams,
  type TimeUnit,
} from "../utils/poisson-process";

/** 来电时间轴 + 累计来电数 N(t) */
function ArrivalTimeline({ times, total, clock, rate }: { times: number[]; total: number; clock: number; rate: number }) {
  const W = 720;
  const H = 220;
  const left = 46;
  const right = 12;
  const plotW = W - left - right;
  const x = (t: number) => left + (t / total) * plotW;
  const shown = times.filter((t) => t <= clock);
  const nMax = Math.max(4, Math.ceil(Math.max(times.length, rate * total) * 1.05));
  const top = 56;
  const bottom = 26;
  const plotH = H - top - bottom;
  const y = (n: number) => top + plotH - (n / nMax) * plotH;
  let d = `M${x(0).toFixed(2)},${y(0).toFixed(2)}`;
  shown.forEach((t, i) => {
    d += ` L${x(t).toFixed(2)},${y(i).toFixed(2)} L${x(t).toFixed(2)},${y(i + 1).toFixed(2)}`;
  });
  d += ` L${x(clock).toFixed(2)},${y(shown.length).toFixed(2)}`;
  const ticks = Array.from({ length: 6 }, (_, i) => Math.round(((total * i) / 5) * 100) / 100);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="电话到达时间轴与累计来电数">
      <line x1={left} x2={W - right} y1={26} y2={26} stroke="#CBD5E1" strokeWidth={2} />
      <text x={left - 6} y={30} textAnchor="end" fontSize={11} fill="#64748B">
        来电
      </text>
      {shown.map((t, i) => (
        <circle key={i} cx={x(t)} cy={26} r={shown.length > 300 ? 2 : 4} fill={COLORS.blue} opacity={0.75} />
      ))}
      <line x1={left} x2={left} y1={top} y2={top + plotH} stroke="#94A3B8" />
      <line x1={left} x2={W - right} y1={top + plotH} y2={top + plotH} stroke="#94A3B8" />
      {[0, 0.5, 1].map((f) => (
        <text key={f} x={left - 6} y={y(nMax * f) + 4} textAnchor="end" fontSize={10} fill="#64748B">
          {Math.round(nMax * f)}
        </text>
      ))}
      <line x1={x(0)} y1={y(0)} x2={x(total)} y2={y(rate * total)} stroke={COLORS.orange} strokeDasharray="5 4" />
      <path d={d} fill="none" stroke={COLORS.blue} strokeWidth={1.8} />
      <line x1={x(clock)} x2={x(clock)} y1={14} y2={top + plotH} stroke={COLORS.red} strokeWidth={1.2} />
      {ticks.map((t) => (
        <text key={t} x={x(t)} y={H - 8} textAnchor="middle" fontSize={11} fill="#64748B">
          {t}
        </text>
      ))}
      <text x={W - right} y={H - 8} textAnchor="end" fontSize={11} fill="#64748B">
        分钟
      </text>
      <text x={left + 6} y={top + 10} fontSize={11} fill="#334155">
        累计来电数 N(t)（蓝），理论平均 λt（橙色虚线）
      </text>
    </svg>
  );
}

/** 第 93 课：呼叫中心电话模拟器 */
export function PoissonProcessLab() {
  const [rate, setRate] = useState(3);
  const [total, setTotal] = useState(10);
  const [reps, setReps] = useState(2000);
  const [windowValue, setWindowValue] = useState(1);
  const [unit, setUnit] = useState<TimeUnit>("minute");
  const [k, setK] = useState(2);
  const [seed, setSeed] = useState(93);
  const [seed2, setSeed2] = useState(930);
  const [speed, setSpeed] = useState(1);

  const windowMin = toMinutes(windowValue, unit);
  const errors = validatePoissonParams({ rate, total, reps, window: windowMin, k });
  const valid = errors.length === 0;

  const times = useMemo(() => (valid ? simulateArrivals(rate, total, createRng(seed)) : []), [valid, rate, total, seed]);
  const play = usePlayback(total, SPEEDS[speed].seconds);
  const clock = play.position;
  const shown = times.filter((t) => t <= clock);
  const gaps = interArrivalGaps(shown);
  const maxGap = gaps.reduce((a, b) => Math.max(a, b), 0);
  const meanGap = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : NaN;
  const perMinute = countsPerWindow(shown, Math.floor(clock + 1e-9), 1).map((c, i) => ({ minute: `${i}–${i + 1}`, count: c }));

  // 等待时间直方图（秒）与指数密度
  const allGaps = interArrivalGaps(times);
  const gapBinW = Math.max(1, Math.round(60 / rate / 4));
  const gapMaxSec = Math.ceil(((4 / rate) * 60) / gapBinW) * gapBinW;
  const nb = Math.max(1, Math.round(gapMaxSec / gapBinW));
  const gapHist = Array.from({ length: nb }, (_, i) => {
    const lo = i * gapBinW;
    const hi = lo + gapBinW;
    const cnt = gaps.filter((g) => g * 60 >= lo && (g * 60 < hi || (i === nb - 1 && g * 60 >= hi))).length;
    const mid = (lo + hi) / 2;
    return {
      label: `${lo}`,
      density: gaps.length ? cnt / gaps.length / gapBinW : 0,
      theory: exponentialPdf(mid / 60, rate) / 60,
    };
  });

  const m = meanCount(rate, windowMin);
  const kMax = valid ? Math.max(poissonUpper(m), k + 1) : 0;
  const freq = useMemo(
    () => (valid ? repeatedCounts(rate, toMinutes(windowValue, unit), reps, createRng(seed2)) : []),
    [valid, rate, windowValue, unit, reps, seed2],
  );
  const lo = valid ? Math.max(0, Math.floor(m - 4 * Math.sqrt(m) - 1)) : 0;
  const hi = Math.min(kMax, lo + 60);
  const probData = valid
    ? Array.from({ length: hi - lo + 1 }, (_, i) => {
        const kk = lo + i;
        return { k: kk, theory: poissonPmf(kk, m), sim: (freq[kk] ?? 0) / reps };
      })
    : [];
  const pk = poissonPmf(k, m);
  const fk = valid ? (freq[k] ?? 0) / reps : 0;
  const simMean = valid ? freq.reduce((s, c, kk) => s + c * kk, 0) / reps : 0;

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">模拟参数</p>
          <LabeledNum label="每分钟平均电话数量 λ" unit="个/分钟" value={rate} onCommit={setRate} step={0.5} min={0.1} max={100} />
          <LabeledNum label="模拟总时间" unit="分钟" value={total} onCommit={setTotal} step={1} min={1} max={600} />
          <LabeledNum label="概率实验重复次数" unit="次" value={reps} onCommit={(v) => setReps(Math.round(v))} step={500} min={10} max={20000} />
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2">
            <p className="text-xs font-semibold text-[#334155]">概率实验：时间区间</p>
            <div className="mt-1 grid grid-cols-[1fr_auto] items-end gap-2">
              <LabeledNum label="区间长度" value={windowValue} onCommit={setWindowValue} step={unit === "second" ? 10 : 0.5} min={0.001} />
              <div className="flex gap-1">
                {(["second", "minute", "hour"] as TimeUnit[]).map((u) => (
                  <Chip key={u} active={unit === u} onClick={() => setUnit(u)}>
                    {UNIT_LABEL[u]}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="mt-2">
              <LabeledNum label="希望计算的电话数量 k" unit="个" value={k} onCommit={(v) => setK(Math.round(v))} step={1} min={0} max={1000} />
            </div>
            <p className="mt-2 text-xs leading-5 text-[#1E3A8A]">
              单位换算：{fmtNum(windowValue, 3)} {UNIT_LABEL[unit]} = {fmtNum(windowMin, 4)} 分钟；区间平均来电数 m = λ × 区间长度 = {fmtNum(rate, 2)} × {fmtNum(windowMin, 4)} = <b>{fmtNum(m, 4)}</b> 个
            </p>
          </div>
          <ErrorList errors={errors} />
        </div>

        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <PlaybackBar
              running={play.running}
              finished={play.finished}
              onStart={() => {
                if (play.finished) setSeed(randomSeed());
                play.start();
              }}
              onPause={play.pause}
              onRestart={() => {
                setSeed(randomSeed());
                play.restart();
              }}
              speed={speed}
              onSpeed={setSpeed}
            />
          </div>
          {valid ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                <StatCard label="模拟时钟" value={`${fmtNum(clock, 2)} 分`} />
                <StatCard label="总电话数量" value={shown.length} tone="blue" hint={`理论平均 λt = ${fmtNum(rate * clock, 1)}`} />
                <StatCard label="平均每分钟电话" value={clock > 0 ? fmtNum(shown.length / clock, 2) : "—"} tone="green" hint={`理论 λ = ${fmtNum(rate, 2)}`} />
                <StatCard label="平均等待间隔" value={Number.isFinite(meanGap) ? `${fmtNum(meanGap * 60, 1)} 秒` : "—"} hint={`理论 1/λ = ${fmtNum(60 / rate, 1)} 秒`} />
                <StatCard label="最长等待间隔" value={gaps.length ? `${fmtNum(maxGap * 60, 1)} 秒` : "—"} tone="orange" hint="含 0 时刻到第一通电话" />
                <StatCard label="完整分钟数" value={perMinute.length} />
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                <p className="text-sm font-semibold text-[#0F172A]">电话到达时间轴（红线 = 当前模拟时刻）</p>
                <ArrivalTimeline times={times} total={total} clock={clock} rate={rate} />
                <p className="text-xs leading-6 text-[#64748B]">
                  每个蓝点是一通电话的到达时刻。相邻电话的间隔由指数分布随机生成：T = −ln(1 − U) / λ，U 为 0～1 之间的均匀随机数。
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                <ChartBox title="每分钟电话数量" note={`每根柱子是一个完整的 1 分钟区间内的来电数；橙色虚线为理论平均 λ = ${fmtNum(rate, 2)}。`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={perMinute} margin={{ top: 8, right: 8, left: -18, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="minute" tick={AXIS_TICK} interval="preserveStartEnd" />
                      <YAxis tick={AXIS_TICK} allowDecimals={false} label={{ value: "个", position: "insideTopLeft", offset: 10, fontSize: 11 }} />
                      <Tooltip formatter={(v) => `${v} 个`} labelFormatter={(l) => `第 ${l} 分钟`} />
                      <ReferenceLine y={rate} stroke={COLORS.orange} strokeDasharray="5 4" />
                      <Bar dataKey="count" name="来电数" fill={COLORS.blue} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartBox>
                <ChartBox title="相邻电话之间的等待时间分布" note={`柱子：模拟等待时间的频率密度（组距 ${gapBinW} 秒，已显示 ${gaps.length} 个间隔）；橙线：指数分布密度 λe^{−λt}。全部模拟共 ${allGaps.length} 个间隔。`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={gapHist} margin={{ top: 8, right: 8, left: -6, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={AXIS_TICK} label={{ value: "等待时间（秒）", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
                      <YAxis tick={AXIS_TICK} tickFormatter={(v: number) => fmtNum(v, 3)} />
                      <Tooltip formatter={(v) => fmtNum(Number(v), 4)} labelFormatter={(l) => `${l} 秒起`} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="density" name="模拟频率密度" fill="#93C5FD" isAnimationActive={false} />
                      <Line dataKey="theory" name="指数分布密度" stroke={COLORS.orange} dot={false} strokeWidth={2} isAnimationActive={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </ChartBox>
              </div>
              {gaps.length > 0 ? (
                <p className="rounded-lg bg-white px-3 py-2 text-xs leading-6 text-[#334155]">
                  最近 8 个等待时间（秒）：{gaps.slice(-8).map((g) => fmtNum(g * 60, 1)).join("、")}
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {valid ? (
        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[#0F172A]">
              概率实验：{fmtNum(windowValue, 3)} {UNIT_LABEL[unit]}内恰好接到 {k} 个电话的概率
            </p>
            <ActionButton onClick={() => setSeed2(randomSeed())}>
              <Shuffle className="h-4 w-4" />
              重新做 {reps} 次实验
            </ActionButton>
          </div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="overflow-x-auto rounded-lg bg-[#F8FAFC] px-2 text-sm">
              <BlockMath
                math={`\\begin{aligned}m&=\\lambda\\times s=${fmtNum(rate, 2)}\\times${fmtNum(windowMin, 4)}=${fmtNum(m, 4)}\\\\P(X=${k})&=\\frac{e^{-m}m^{${k}}}{${k}!}=\\frac{e^{-${fmtNum(m, 4)}}\\times${fmtNum(m, 4)}^{${k}}}{${k <= 20 ? factorial(k) : `${k}!`}}\\\\&=\\frac{${fmtNum(Math.exp(-m), 6)}\\times${k <= 20 ? fmtNum(m ** k, 4) : "\\cdots"}}{${k <= 20 ? factorial(k) : `${k}!`}}\\approx${fmtNum(pk, 6)}\\end{aligned}`}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2 flex items-center gap-2">
                <KindBadge kind="theory" />
                <KindBadge kind="simulation" />
              </div>
              <StatCard label="理论泊松概率" value={fmtNum(pk, 4)} tone="blue" />
              <StatCard label="模拟频率" value={fmtNum(fk, 4)} tone="orange" hint={`${freq[k] ?? 0} / ${reps} 次`} />
              <StatCard label="理论平均次数 m" value={fmtNum(m, 3)} />
              <StatCard label="模拟平均次数" value={fmtNum(simMean, 3)} />
            </div>
          </div>
          <ChartBox title={`电话数量的概率分布：Poisson(m = ${fmtNum(m, 3)})`} height={280} note={`横轴：区间内电话数量 k；纵轴：概率。深蓝柱 = 理论概率，橙柱 = ${reps} 次独立模拟中出现的频率；红色标注的是你选择的 k = ${k}。`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={probData} margin={{ top: 8, right: 8, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="k" tick={AXIS_TICK} label={{ value: "电话数量 k", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
                <YAxis tick={AXIS_TICK} tickFormatter={(v: number) => fmtNum(v, 2)} label={{ value: "概率", position: "insideTopLeft", offset: 10, fontSize: 11 }} />
                <Tooltip formatter={(v) => fmtNum(Number(v), 4)} labelFormatter={(l) => `k = ${l}`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="theory" name="理论概率" fill={COLORS.blue} isAnimationActive={false}>
                  {probData.map((d) => (
                    <Cell key={d.k} fill={d.k === k ? COLORS.red : COLORS.blue} />
                  ))}
                </Bar>
                <Bar dataKey="sim" name="模拟频率" fill={COLORS.orange} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
          <p className="text-xs leading-6 text-[#64748B]">
            理论概率之和（图中范围）= {fmtPercent(probData.reduce((s, d) => s + d.theory, 0), 3)}。重复次数越多，橙柱越贴近蓝柱；时间单位必须先换算成与 λ 一致的“分钟”，例如 λ = 3 个/分钟时，30 秒的平均来电数是 1.5 而不是 90。
          </p>
        </div>
      ) : null}
    </div>
  );
}
