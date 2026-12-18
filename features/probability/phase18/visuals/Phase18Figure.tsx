"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Shuffle } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { ActionButton, Chip, Notice } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { KMChart } from "../components/KMChart";
import { AXIS_TICK, COLORS, ChartBox, PlaybackBar, SPEEDS, fmtNum, fmtPercent, usePlayback } from "../components/LabKit";
import type { Phase18Figure as Phase18FigureData } from "../types";
import { DEFAULT_P, PAGE_COLORS, PAGE_LABELS, distributionSequence, stationaryDistribution } from "../utils/markov-chain";
import { exponentialSurvival, poissonPmf } from "../utils/poisson-process";
import { mm1 } from "../utils/queueing-theory";
import {
  DEFAULT_CHANGE_PROBS,
  MACHINE_STATES,
  MACHINE_STATE_COLORS,
  MACHINE_STATE_LABELS,
  distributionAtStep,
  pathSegments,
  simulateMachine,
} from "../utils/stochastic-process";
import { kaplanMeier, simulateMachines, weibullSurvival, type SurvivalRecord } from "../utils/survival-analysis";

/** 图 1：同一个随机过程的多条样本路径；固定时刻 t 的 X(t) 是随机变量 */
function SamplePathsFigure() {
  const [seed, setSeed] = useState(91);
  const [speed, setSpeed] = useState(1);
  const hours = 24;
  const interval = 0.5;
  const steps = hours / interval;
  const paths = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: 400 }, () =>
      simulateMachine({ hours, interval, initial: 0, change: DEFAULT_CHANGE_PROBS, rule: "memoryless", agingPerHour: 0 }, rng),
    );
  }, [seed]);
  const play = usePlayback(steps, SPEEDS[speed].seconds);
  const k = Math.floor(play.position);
  const dist = distributionAtStep(paths, k);
  const W = 720;
  const left = 70;
  const x = (t: number) => left + (t / (hours + interval)) * (W - left - 10);
  return (
    <div className="space-y-3">
      <PlaybackBar
        running={play.running}
        finished={play.finished}
        onStart={play.start}
        onPause={play.pause}
        onRestart={play.restart}
        speed={speed}
        onSpeed={setSpeed}
        startLabel="让时间 t 前进"
        extra={
          <ActionButton onClick={() => setSeed(randomSeed())}>
            <Shuffle className="h-4 w-4" />
            重新抽样 400 台机器
          </ActionButton>
        }
      />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">5 台同型号机器的样本路径（每条色带 = 一次“实现”）</p>
          <svg viewBox={`0 0 ${W} 190`} className="h-auto w-full" role="img" aria-label="多条样本路径">
            {paths.slice(0, 5).map((p, row) => (
              <g key={row}>
                <text x={left - 8} y={22 + row * 32} textAnchor="end" fontSize={11} fill="#64748B">
                  机器 {row + 1}
                </text>
                {pathSegments(p, interval).map((g, i) => (
                  <rect key={i} x={x(g.start)} y={10 + row * 32} width={Math.max(0.5, x(g.end) - x(g.start))} height={18} fill={MACHINE_STATE_COLORS[g.state]} />
                ))}
              </g>
            ))}
            <line x1={x(k * interval)} x2={x(k * interval)} y1={4} y2={170} stroke="#0F172A" strokeWidth={2} />
            <text x={x(k * interval)} y={184} textAnchor="middle" fontSize={11} fill="#0F172A">
              t = {fmtNum(k * interval, 1)} 小时
            </text>
          </svg>
          <p className="text-xs leading-6 text-[#64748B]">规则相同、起点相同（都从正常运行开始），但每台机器的路径都不一样——这就是“随机”过程。</p>
        </div>
        <ChartBox title={`t = ${fmtNum(k * interval, 1)} 小时时，400 台机器的状态分布`} note="竖线停在哪个时刻，就得到该时刻的随机变量 X(t) 的频率分布。t = 0 时全部正常；随着时间推移分布逐渐稳定。">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={MACHINE_STATES.map((s) => ({ name: MACHINE_STATE_LABELS[s], s, p: dist[s] }))} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={AXIS_TICK} />
              <YAxis tick={AXIS_TICK} domain={[0, 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
              <Tooltip formatter={(v) => fmtPercent(Number(v))} />
              <Bar dataKey="p" name="频率" isAnimationActive={false}>
                {MACHINE_STATES.map((s) => (
                  <Cell key={s} fill={MACHINE_STATE_COLORS[s]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>
      </div>
    </div>
  );
}

const CYCLE_P = [
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 0],
];

/** 图 2：πₙ 逐步演化；默认链收敛，循环链不收敛 */
function ConvergenceFigure() {
  const [start, setStart] = useState(0);
  const [cyclic, setCyclic] = useState(false);
  const [speed, setSpeed] = useState(1);
  const N = 20;
  const P = cyclic ? CYCLE_P : DEFAULT_P;
  const pi0 = [0, 0, 0].map((_, j) => (j === start ? 1 : 0));
  const seq = distributionSequence(pi0, P, N);
  const st = stationaryDistribution(P);
  const play = usePlayback(N, SPEEDS[speed].seconds);
  const n = Math.floor(play.position);
  const data = seq.slice(0, n + 1).map((v, i) => ({ n: i, a: v[0], b: v[1], c: v[2] }));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#64748B]">起点</span>
        {PAGE_LABELS.map((lab, j) => (
          <Chip key={lab} active={start === j} onClick={() => setStart(j)}>
            全部在{lab}
          </Chip>
        ))}
        <span className="ml-2 text-xs text-[#64748B]">转移矩阵</span>
        <Chip active={!cyclic} onClick={() => setCyclic(false)}>
          本课默认矩阵
        </Chip>
        <Chip active={cyclic} onClick={() => setCyclic(true)}>
          反例：A→B→C→A 循环
        </Chip>
      </div>
      <PlaybackBar running={play.running} finished={play.finished} onStart={play.start} onPause={play.pause} onRestart={play.restart} speed={speed} onSpeed={setSpeed} startLabel="逐步计算 πₙ" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <ChartBox title="πₙ 的三个分量随步数 n 的变化（虚线 = 平稳分布）" height={280}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="n" type="number" domain={[0, N]} tick={AXIS_TICK} label={{ value: "步数 n", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
              <YAxis domain={[0, 1]} tick={AXIS_TICK} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
              <Tooltip formatter={(v) => fmtNum(Number(v), 4)} labelFormatter={(l) => `n = ${l}`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {st.pi
                ? st.pi.map((p, j) => <ReferenceLine key={j} y={p} stroke={PAGE_COLORS[j]} strokeDasharray="4 4" />)
                : null}
              <Line dataKey="a" name={PAGE_LABELS[0]} stroke={PAGE_COLORS[0]} strokeWidth={2} isAnimationActive={false} dot={{ r: 2 }} />
              <Line dataKey="b" name={PAGE_LABELS[1]} stroke={PAGE_COLORS[1]} strokeWidth={2} isAnimationActive={false} dot={{ r: 2 }} />
              <Line dataKey="c" name={PAGE_LABELS[2]} stroke={PAGE_COLORS[2]} strokeWidth={2} isAnimationActive={false} dot={{ r: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm">
          <p className="font-semibold text-[#0F172A]">第 {n} 步</p>
          {PAGE_LABELS.map((lab, j) => (
            <p key={lab} className="tabular-nums" style={{ color: PAGE_COLORS[j] }}>
              {lab}：{fmtNum(seq[n][j], 4)}
              {st.pi ? <span className="text-[#94A3B8]">（平稳 {fmtNum(st.pi[j], 4)}）</span> : null}
            </p>
          ))}
          <Notice tone={st.converges ? "green" : "orange"}>{st.message}</Notice>
        </div>
      </div>
    </div>
  );
}

const WINDOWS = [
  { label: "30 秒", minutes: 0.5 },
  { label: "1 分钟", minutes: 1 },
  { label: "2 分钟", minutes: 2 },
  { label: "5 分钟", minutes: 5 },
];

/** 图 3：泊松分布形状随 λ 与区间长度变化 */
function PoissonShapeFigure() {
  const [windowIdx, setWindowIdx] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [manualRate, setManualRate] = useState(3);
  const play = usePlayback(55, SPEEDS[speed].seconds);
  const rate = play.finished ? manualRate : Math.round((0.5 + play.position / 10) * 10) / 10;
  const s = WINDOWS[windowIdx].minutes;
  const m = rate * s;
  const kMax = Math.max(10, Math.ceil(m + 4 * Math.sqrt(m) + 2));
  const pmf = Array.from({ length: kMax + 1 }, (_, k) => ({ k, p: poissonPmf(k, m) }));
  const surv = Array.from({ length: 61 }, (_, i) => {
    const t = i * 2;
    return { t, p: exponentialSurvival(t / 60, rate) };
  });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#64748B]">时间区间</span>
        {WINDOWS.map((w, i) => (
          <Chip key={w.label} active={windowIdx === i} onClick={() => setWindowIdx(i)}>
            {w.label}
          </Chip>
        ))}
        <label className="ml-2 flex items-center gap-2 text-xs text-[#64748B]">
          λ（个/分钟）
          <input type="range" min={0.5} max={6} step={0.1} value={manualRate} onChange={(e) => setManualRate(Number(e.target.value))} aria-label="到达率" />
          <b className="w-8 text-[#0F172A]">{fmtNum(rate, 1)}</b>
        </label>
      </div>
      <PlaybackBar running={play.running} finished={play.finished} onStart={play.start} onPause={play.pause} onRestart={play.restart} speed={speed} onSpeed={setSpeed} startLabel="λ 从 0.5 增加到 6" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <ChartBox title={`${WINDOWS[windowIdx].label}内来电数的分布：m = λ × s = ${fmtNum(rate, 1)} × ${s} = ${fmtNum(m, 2)}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pmf} margin={{ top: 8, right: 8, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="k" tick={AXIS_TICK} label={{ value: "电话数量 k", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
              <YAxis tick={AXIS_TICK} tickFormatter={(v: number) => fmtNum(v, 2)} />
              <Tooltip formatter={(v) => fmtNum(Number(v), 4)} labelFormatter={(l) => `k = ${l}`} />
              <Bar dataKey="p" name="P(X = k)" fill={COLORS.blue} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>
        <ChartBox title="等待下一通电话超过 t 秒的概率 P(T > t) = e^(−λt)" note={`平均等待 1/λ = ${fmtNum(60 / rate, 1)} 秒。λ 越大，曲线下降越快。`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={surv} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="t" type="number" domain={[0, 120]} tick={AXIS_TICK} label={{ value: "t（秒）", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
              <YAxis domain={[0, 1]} tick={AXIS_TICK} />
              <Tooltip formatter={(v) => fmtNum(Number(v), 4)} labelFormatter={(l) => `t = ${l} 秒`} />
              <Line dataKey="p" name="P(T > t)" stroke={COLORS.orange} strokeWidth={2} dot={false} isAnimationActive={false} />
              <ReferenceDot x={Math.min(120, Math.round(60 / rate))} y={exponentialSurvival(Math.round(60 / rate) / 60, rate)} r={4} fill={COLORS.red} />
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
      </div>
    </div>
  );
}

/** 图 4：ρ → 1 时等待时间急剧增长 */
function QueueExplosionFigure() {
  const [mu, setMu] = useState(10);
  const [speed, setSpeed] = useState(1);
  const [manualLambda, setManualLambda] = useState(8);
  const play = usePlayback(97, SPEEDS[speed].seconds);
  const lambda = play.finished ? Math.min(manualLambda, mu * 0.99) : Math.round(mu * (0.02 + play.position / 100) * 100) / 100;
  const curve = Array.from({ length: 99 }, (_, i) => {
    const rho = (i + 1) / 100;
    const met = mm1(rho * mu, mu);
    return { rho, L: met.L, Wq: met.Wq * 60 };
  });
  const cur = mm1(lambda, mu);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
        <label className="flex items-center gap-2">
          服务率 μ（人/小时）
          <input type="range" min={4} max={30} step={1} value={mu} onChange={(e) => setMu(Number(e.target.value))} aria-label="服务率" />
          <b className="text-[#0F172A]">{mu}</b>
        </label>
        <label className="flex items-center gap-2">
          到达率 λ（人/小时）
          <input type="range" min={0.5} max={mu * 0.99} step={0.1} value={Math.min(manualLambda, mu * 0.99)} onChange={(e) => setManualLambda(Number(e.target.value))} aria-label="到达率" />
          <b className="text-[#0F172A]">{fmtNum(lambda, 2)}</b>
        </label>
      </div>
      <PlaybackBar running={play.running} finished={play.finished} onStart={play.start} onPause={play.pause} onRestart={play.restart} speed={speed} onSpeed={setSpeed} startLabel="让顾客越来越多" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_260px]">
        <ChartBox title="M/M/1：平均排队等待 Wq（分钟）与系统平均人数 L 随利用率 ρ 的变化" height={280} note="红点 = 当前 λ。ρ 从 0.5 增加到 0.9，Wq 不是翻倍，而是变成约 9 倍。">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve} margin={{ top: 8, right: 12, left: -6, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="rho" type="number" domain={[0, 1]} tick={AXIS_TICK} tickFormatter={(v: number) => v.toFixed(1)} label={{ value: "ρ = λ/μ", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
              <YAxis yAxisId="w" tick={AXIS_TICK} domain={[0, Math.ceil((0.9 / (mu * 0.1)) * 60 * 1.6)]} allowDataOverflow />
              <YAxis yAxisId="l" orientation="right" tick={AXIS_TICK} domain={[0, 15]} allowDataOverflow />
              <Tooltip formatter={(v) => fmtNum(Number(v), 2)} labelFormatter={(l) => `ρ = ${fmtNum(Number(l), 2)}`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line yAxisId="w" dataKey="Wq" name="Wq（分钟，左轴）" stroke={COLORS.orange} strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line yAxisId="l" dataKey="L" name="L（人，右轴）" stroke={COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
              {cur.stable ? <ReferenceDot yAxisId="w" x={cur.rho} y={cur.Wq * 60} r={5} fill={COLORS.red} ifOverflow="hidden" /> : null}
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
        <div className="space-y-1 rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm tabular-nums">
          <p className="font-semibold text-[#0F172A]">当前：λ = {fmtNum(lambda, 2)}，μ = {mu}</p>
          <p>ρ = {fmtNum(cur.rho, 3)}</p>
          <p>L = {fmtNum(cur.L, 3)} 人</p>
          <p>Lq = {fmtNum(cur.Lq, 3)} 人</p>
          <p>W = {fmtNum(cur.W * 60, 2)} 分钟</p>
          <p className="font-semibold text-[#9A3412]">Wq = {fmtNum(cur.Wq * 60, 2)} 分钟</p>
          <p className="pt-2 text-xs leading-5 text-[#64748B]">ρ 越接近 1，分母 1 − ρ 越接近 0，等待时间急剧变大；ρ ≥ 1 时不存在稳态。</p>
        </div>
      </div>
    </div>
  );
}

function empiricalSteps(records: readonly SurvivalRecord[]): { time: number; survival: number }[] {
  const n = records.length;
  const times = [...new Set(records.map((r) => r.time))].sort((a, b) => a - b);
  const steps = [{ time: 0, survival: 1 }];
  times.forEach((t) => steps.push({ time: t, survival: records.filter((r) => r.time > t).length / n }));
  return steps;
}

/** 图 5：处理删失的三种做法与真实生存曲线对比 */
function CensoringBiasFigure() {
  const [seed, setSeed] = useState(95);
  const shape = 1.5;
  const scale = 600;
  const records = useMemo(() => simulateMachines(100, shape, scale, 500, createRng(seed)), [seed]);
  const km = kaplanMeier(records);
  const events = records.filter((r) => r.event);
  return (
    <div className="space-y-3">
      <ActionButton onClick={() => setSeed(randomSeed())}>
        <Shuffle className="h-4 w-4" />
        重新模拟 100 台机器
      </ActionButton>
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="text-sm font-semibold text-[#0F172A]">
          100 台机器：{km.events} 台观察到故障，{km.censored} 台右删失
        </p>
        <KMChart
          km={km}
          records={records}
          xMax={520}
          extra={[
            { label: "真实生存函数", color: "#94A3B8", dash: "2 3", f: (t) => weibullSurvival(t, shape, scale) },
            { label: "错误：把删失当故障", color: COLORS.red, dash: "6 4", steps: empiricalSteps(records.map((r) => ({ ...r, event: true }))) },
            { label: "错误：删掉删失数据", color: COLORS.orange, dash: "6 4", steps: empiricalSteps(events) },
          ]}
          ariaLabel="三种删失处理方法与真实生存曲线对比"
        />
        <div className="mt-1 flex flex-wrap gap-3 text-xs">
          <span className="text-[#2563EB]">━ Kaplan–Meier（正确）</span>
          <span className="text-[#94A3B8]">┅ 真实生存函数（模拟时已知）</span>
          <span className="text-[#DC2626]">╍ 把删失当故障</span>
          <span className="text-[#F59E0B]">╍ 删掉删失数据</span>
        </div>
      </div>
    </div>
  );
}

interface Phase18FigureProps {
  figure: Phase18FigureData;
  index: number;
}

export function Phase18Figure({ figure, index }: Phase18FigureProps) {
  let body = null;
  switch (figure.id) {
    case "sample-paths":
      body = <SamplePathsFigure />;
      break;
    case "distribution-convergence":
      body = <ConvergenceFigure />;
      break;
    case "poisson-shape":
      body = <PoissonShapeFigure />;
      break;
    case "queue-explosion":
      body = <QueueExplosionFigure />;
      break;
    case "censoring-bias":
      body = <CensoringBiasFigure />;
      break;
  }
  return (
    <figure className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:p-4">
      <figcaption>
        <p className="text-sm font-semibold text-[#0F172A]">
          图 {index}：{figure.title}
        </p>
        <p className="mt-1 text-xs leading-6 text-[#64748B]">
          <RichText text={figure.caption} />
        </p>
      </figcaption>
      {body}
    </figure>
  );
}
