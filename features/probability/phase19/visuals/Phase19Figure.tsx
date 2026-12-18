"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { Shuffle } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { ActionButton, Chip } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { AXIS_TICK, COLORS, ChartBox, PlaybackBar, SPEEDS, fmtNum, fmtPercent, usePlayback } from "../../phase18/components/LabKit";
import type { Phase19Figure as Phase19FigureData } from "../types";
import { posteriorOf } from "../utils/bayesian-inference";
import { weibullHazard, weibullSurvival } from "../utils/failure-prediction";
import { binaryEntropy, selfInformation } from "../utils/information-entropy";
import { binomialSample } from "../utils/production-risk";
import { wilson } from "../utils/production-data";

/** 图：1000 件产品的自然频数图，先验越小，报警中的误报越多 */
function BaseRateFigure() {
  const [prior, setPrior] = useState(0.2);
  const sens = 0.85;
  const fpr = 0.1;
  const total = 1000;
  const fault = Math.round(total * prior);
  const tp = Math.round(fault * sens);
  const fp = Math.round((total - fault) * fpr);
  const cells = Array.from({ length: total }, (_, i) => (i < tp ? "tp" : i < fault ? "fn" : i < fault + fp ? "fp" : "tn"));
  const color = { tp: COLORS.red, fn: "#FCA5A5", fp: COLORS.orange, tn: "#E2E8F0" } as const;
  const curve = Array.from({ length: 100 }, (_, i) => {
    const p = 0.001 * 500 ** (i / 99);
    return { p: p * 100, post: posteriorOf({ prior: p, sensitivity: sens, falsePositive: fpr }, "positive") };
  });
  const post = posteriorOf({ prior, sensitivity: sens, falsePositive: fpr }, "positive");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        先验故障率
        {[0.01, 0.05, 0.2, 0.5].map((p) => (
          <Chip key={p} active={Math.abs(prior - p) < 1e-9} onClick={() => setPrior(p)}>
            {fmtPercent(p, 0)}
          </Chip>
        ))}
        <input type="range" min={0.001} max={0.6} step={0.001} value={prior} onChange={(e) => setPrior(Number(e.target.value))} aria-label="先验故障率" />
        <b className="text-[#0F172A]">{fmtPercent(prior, 1)}</b>
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">1000 件产品（灵敏度 85%，误报率 10%）</p>
          <svg viewBox="0 0 400 250" className="h-auto w-full" role="img" aria-label="1000 件产品的检测结果">
            {cells.map((c, i) => (
              <rect key={i} x={(i % 40) * 10 + 1} y={Math.floor(i / 40) * 10 + 1} width={8} height={8} rx={2} fill={color[c]} />
            ))}
          </svg>
          <div className="mt-1 flex flex-wrap gap-3 text-xs">
            <span style={{ color: COLORS.red }}>■ 故障且报警 {tp}</span>
            <span style={{ color: "#F87171" }}>■ 故障但漏报 {fault - tp}</span>
            <span style={{ color: COLORS.orange }}>■ 正常但误报 {fp}</span>
            <span className="text-[#94A3B8]">■ 正常且未报警 {total - fault - fp}</span>
          </div>
          <p className="mt-1 text-sm text-[#334155]">
            报警的 {tp + fp} 件中真正故障的 {tp} 件：P(F|+) ≈ {tp}/{tp + fp} = <b>{fmtPercent(tp + fp ? tp / (tp + fp) : Number.NaN, 1)}</b>（精确值 {fmtPercent(post, 2)}）
          </p>
        </div>
        <ChartBox title="报警后的故障概率 P(F|+) 随先验故障率的变化（横轴为对数刻度）" height={300} note="同一台检测设备：故障很少见时，报警大多是误报；故障常见时，报警大多可信。">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="p" type="number" scale="log" domain={[0.1, 50]} ticks={[0.1, 0.5, 1, 5, 10, 50]} tick={AXIS_TICK} tickFormatter={(v: number) => `${v}%`} />
              <YAxis domain={[0, 1]} tick={AXIS_TICK} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
              <Tooltip formatter={(v) => fmtPercent(Number(v), 2)} labelFormatter={(l) => `先验 ${fmtNum(Number(l), 2)}%`} />
              <Line dataKey="post" name="P(F|+)" stroke={COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
              {prior * 100 >= 0.1 && prior * 100 <= 50 ? <ReferenceDot x={prior * 100} y={post} r={5} fill={COLORS.red} /> : null}
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
      </div>
    </div>
  );
}

/** 图：二元熵曲线与信息量曲线，动画让 p 从 0 走到 1 */
function BinaryEntropyFigure() {
  const [speed, setSpeed] = useState(1);
  const play = usePlayback(100, SPEEDS[speed].seconds);
  const p = play.finished ? 0.98 : Math.min(1, play.position / 100);
  const data = Array.from({ length: 201 }, (_, i) => {
    const x = i / 200;
    return { x, h: binaryEntropy(x), info: x > 0 ? Math.min(8, selfInformation(x)) : null };
  });
  return (
    <div className="space-y-3">
      <PlaybackBar running={play.running} finished={play.finished} onStart={play.start} onPause={play.pause} onRestart={play.restart} speed={speed} onSpeed={setSpeed} startLabel="让合格率 p 从 0 走到 1" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_260px]">
        <ChartBox title="二分类：合格率 p 与信息熵 H(p)、单个结果信息量 −log₂p" height={280}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="x" type="number" domain={[0, 1]} tick={AXIS_TICK} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} label={{ value: "合格率 p", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
              <YAxis domain={[0, 4]} allowDataOverflow tick={AXIS_TICK} />
              <Tooltip formatter={(v) => `${fmtNum(Number(v), 4)} bit`} labelFormatter={(l) => `p = ${fmtPercent(Number(l), 1)}`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line dataKey="h" name="熵 H(p)" stroke={COLORS.purple} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              <Line dataKey="info" name="“合格”的信息量 −log₂p" stroke={COLORS.orange} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
              <ReferenceLine x={0.5} stroke="#CBD5E1" strokeDasharray="3 3" />
              <ReferenceDot x={p} y={binaryEntropy(p)} r={6} fill={COLORS.red} />
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
        <div className="space-y-1 rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm tabular-nums">
          <p className="font-semibold text-[#0F172A]">p = {fmtPercent(p, 1)}</p>
          <p>H = {fmtNum(binaryEntropy(p), 4)} bit</p>
          <p className="text-xs leading-5 text-[#64748B]">生产线 A（p = 98%）：H = {fmtNum(binaryEntropy(0.98), 4)} bit</p>
          <p className="text-xs leading-5 text-[#64748B]">生产线 B（p = 50%）：H = {fmtNum(binaryEntropy(0.5), 4)} bit</p>
          <p className="pt-2 text-xs leading-5 text-[#64748B]">曲线左右对称：p = 2% 与 p = 98% 的熵相同——熵只关心“有多难猜”，不关心哪一种结果是好是坏。</p>
        </div>
      </div>
    </div>
  );
}

/** 图：多个独立风险“至少发生一个”的概率 vs 错误的直接相加 */
function RiskNotAdditiveFigure() {
  const [p, setP] = useState(0.05);
  const data = Array.from({ length: 50 }, (_, i) => {
    const n = i + 1;
    return { n, exact: 1 - (1 - p) ** n, naive: n * p };
  });
  const cross = data.find((d) => d.naive > 1);
  return (
    <div className="space-y-3">
      <label className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        每个风险事件的发生概率 p
        <input type="range" min={0.005} max={0.3} step={0.005} value={p} onChange={(e) => setP(Number(e.target.value))} aria-label="单个风险概率" />
        <b className="text-[#0F172A]">{fmtPercent(p, 1)}</b>
      </label>
      <ChartBox title="n 个相互独立的风险：至少发生一个的概率" height={280} note={`蓝线 1 − (1 − p)^n 永远不超过 1；红色虚线 n·p 在 n = ${cross ? cross.n : "> 50"} 时超过 1，这在概率上是不可能的。p 很小、n 很少时两者接近，所以“相加”只是一种近似。`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="n" tick={AXIS_TICK} label={{ value: "风险事件个数 n", position: "insideBottomRight", offset: -2, fontSize: 11 }} />
            <YAxis domain={[0, 1.5]} allowDataOverflow tick={AXIS_TICK} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
            <Tooltip formatter={(v) => fmtPercent(Number(v), 2)} labelFormatter={(l) => `n = ${l}`} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <ReferenceLine y={1} stroke="#94A3B8" />
            <Line dataKey="exact" name="正确：1 − (1 − p)^n" stroke={COLORS.blue} strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <Line dataKey="naive" name="错误：n × p" stroke={COLORS.red} strokeDasharray="6 4" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartBox>
    </div>
  );
}

const SHAPES = [0.5, 1, 2, 3.5];
const SHAPE_COLORS = [COLORS.orange, COLORS.slate, COLORS.blue, COLORS.red];

/** 图：威布尔形状参数决定风险率的形状 */
function HazardShapesFigure() {
  const [k, setK] = useState(2);
  const eta = 1000;
  const data = Array.from({ length: 100 }, (_, i) => {
    const t = 25 + i * 25;
    const row: Record<string, number> = { t };
    SHAPES.forEach((s) => {
      row[`h${s}`] = weibullHazard(t, s, eta) * 1000;
      row[`s${s}`] = weibullSurvival(t, s, eta);
    });
    row.hk = weibullHazard(t, k, eta) * 1000;
    row.sk = weibullSurvival(t, k, eta);
    return row;
  });
  return (
    <div className="space-y-3">
      <label className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        自己调节形状参数 k（尺度 η = 1000 小时）
        <input type="range" min={0.3} max={5} step={0.1} value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="形状参数" />
        <b className="text-[#0F172A]">{fmtNum(k, 1)}</b>
        <span>{k < 0.95 ? "→ 早期故障型（磨合期）" : k <= 1.05 ? "→ 随机故障型（无记忆）" : "→ 老化磨损型"}</span>
      </label>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <ChartBox title="风险率 h(t)（每千小时）" height={280}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="t" tick={AXIS_TICK} />
              <YAxis domain={[0, 6]} allowDataOverflow tick={AXIS_TICK} />
              <Tooltip formatter={(v) => fmtNum(Number(v), 3)} labelFormatter={(l) => `t = ${l} 小时`} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {SHAPES.map((s, i) => (
                <Line key={s} dataKey={`h${s}`} name={`k = ${s}`} stroke={SHAPE_COLORS[i]} strokeWidth={1.2} strokeOpacity={0.5} dot={false} isAnimationActive={false} />
              ))}
              <Line dataKey="hk" name={`你的 k = ${fmtNum(k, 1)}`} stroke={COLORS.purple} strokeWidth={3} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
        <ChartBox title="生存函数 S(t) = exp(−(t/η)^k)" height={280}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="t" tick={AXIS_TICK} />
              <YAxis domain={[0, 1]} tick={AXIS_TICK} />
              <Tooltip formatter={(v) => fmtNum(Number(v), 3)} labelFormatter={(l) => `t = ${l} 小时`} />
              <ReferenceLine x={eta} stroke="#CBD5E1" strokeDasharray="3 3" label={{ value: "η", fontSize: 11, fill: "#64748B" }} />
              {SHAPES.map((s, i) => (
                <Line key={s} dataKey={`s${s}`} name={`k = ${s}`} stroke={SHAPE_COLORS[i]} strokeWidth={1.2} strokeOpacity={0.5} dot={false} isAnimationActive={false} />
              ))}
              <Line dataKey="sk" name={`k = ${fmtNum(k, 1)}`} stroke={COLORS.purple} strokeWidth={3} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
      </div>
    </div>
  );
}

/** 图：样本越大，不良率估计越稳定，区间越窄 */
function SampleSizeFigure() {
  const [n, setN] = useState(500);
  const [seed, setSeed] = useState(100);
  const p = 0.02;
  const sims = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: 30 }, (_, i) => {
      const x = binomialSample(n, p, rng);
      const w = wilson(x, n);
      return { i: i + 1, est: x / n, lo: w.lower, hi: w.upper, covers: w.lower <= p && p <= w.upper };
    });
  }, [n, seed]);
  const widthCurve = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].map((m) => {
    const w = wilson(Math.round(m * p), m);
    return { n: m, width: (w.upper - w.lower) * 100 };
  });
  const cover = sims.filter((s) => s.covers).length;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        每次抽检的产品数 n
        {[50, 200, 500, 2000, 10000].map((m) => (
          <Chip key={m} active={n === m} onClick={() => setN(m)}>
            {m}
          </Chip>
        ))}
        <ActionButton onClick={() => setSeed(randomSeed())}>
          <Shuffle className="h-4 w-4" />
          重新抽检 30 批
        </ActionButton>
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <ChartBox title={`真实不良率 2%：30 批抽检（每批 ${n} 件）得到的估计值与 95% 区间`} height={280} note={`${cover} / 30 个区间覆盖了真实值 2%（理论上约 95%）。n 越大，估计点越集中。`}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="i" type="number" domain={[0, 31]} tick={AXIS_TICK} name="批次" />
              <YAxis dataKey="est" type="number" domain={[0, 0.08]} allowDataOverflow tick={AXIS_TICK} tickFormatter={(v: number) => `${fmtNum(v * 100, 0)}%`} />
              <Tooltip formatter={(v) => fmtPercent(Number(v), 2)} />
              <ReferenceLine y={p} stroke={COLORS.green} strokeWidth={2} />
              {sims.map((s) => (
                <ReferenceLine key={s.i} segment={[{ x: s.i, y: s.lo }, { x: s.i, y: s.hi }]} stroke={s.covers ? "#93C5FD" : COLORS.red} strokeWidth={2} ifOverflow="hidden" />
              ))}
              <Scatter data={sims} fill={COLORS.blue} isAnimationActive={false} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartBox>
        <ChartBox title="95% 区间宽度（百分点）随样本量的变化（横轴为对数刻度）" height={280} note="样本量变成 4 倍，区间宽度大约减半（宽度 ∝ 1/√n）。">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={widthCurve} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="n" type="number" scale="log" domain={[50, 50000]} ticks={[50, 500, 5000, 50000]} tick={AXIS_TICK} />
              <YAxis tick={AXIS_TICK} />
              <Tooltip formatter={(v) => `${fmtNum(Number(v), 3)} 个百分点`} labelFormatter={(l) => `n = ${l}`} />
              <Line dataKey="width" name="区间宽度" stroke={COLORS.purple} strokeWidth={2} isAnimationActive={false} />
              <ReferenceDot x={n} y={(() => { const w = wilson(Math.round(n * p), n); return (w.upper - w.lower) * 100; })()} r={5} fill={COLORS.red} />
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
      </div>
    </div>
  );
}

interface Phase19FigureProps {
  figure: Phase19FigureData;
  index: number;
}

export function Phase19Figure({ figure, index }: Phase19FigureProps) {
  let body = null;
  switch (figure.id) {
    case "base-rate":
      body = <BaseRateFigure />;
      break;
    case "binary-entropy":
      body = <BinaryEntropyFigure />;
      break;
    case "risk-not-additive":
      body = <RiskNotAdditiveFigure />;
      break;
    case "hazard-shapes":
      body = <HazardShapesFigure />;
      break;
    case "sample-size-certainty":
      body = <SampleSizeFigure />;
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
