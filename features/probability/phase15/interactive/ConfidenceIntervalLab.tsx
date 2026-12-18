"use client";

import { useMemo, useRef, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Play, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed, type Rng } from "../../phase14/utils/random";
import { fmt, fmtPct } from "../../phase14/utils/statistics";
import { IntervalStack } from "../components/IntervalGraphics";
import { NumberField } from "../components/NumberField";
import {
  coverageRateSD,
  simulateCoverage,
  summarizeCoverage,
  theoreticalZWidth,
  type IntervalMethod,
  type SimulatedInterval,
} from "../utils/confidence-interval";
import { twoSidedCritical } from "../utils/distributions";

const LEVELS = [0.9, 0.95, 0.99] as const;
const SIZES = [10, 30, 100, 500] as const;
const REPS = [100, 500, 1000] as const;
const SHOW_MAX = 100;

interface RunInfo {
  mu: number;
  sigma: number;
  n: number;
  confidence: number;
  method: IntervalMethod;
}

/** 第 78 课：95% 置信区间覆盖率模拟器 */
export function ConfidenceIntervalLab() {
  const [mu, setMu] = useState(100);
  const [sigma, setSigma] = useState(2);
  const [n, setN] = useState<number>(30);
  const [confidence, setConfidence] = useState<number>(0.95);
  const [method, setMethod] = useState<IntervalMethod>("z");
  const [reps, setReps] = useState<number>(100);
  const [rows, setRows] = useState<SimulatedInterval[]>([]);
  const [info, setInfo] = useState<RunInfo | null>(null);
  const [onlyMissed, setOnlyMissed] = useState(false);
  const rngRef = useRef<Rng | null>(null);

  function getRng(): Rng {
    if (!rngRef.current) rngRef.current = createRng(randomSeed());
    return rngRef.current;
  }

  function run() {
    setRows(simulateCoverage(mu, sigma, n, confidence, method, reps, getRng()));
    setInfo({ mu, sigma, n, confidence, method });
  }

  const summary = rows.length > 0 ? summarizeCoverage(rows) : null;
  const sdRate = info ? coverageRateSD(info.confidence, rows.length) : Number.NaN;

  const shown = useMemo(() => {
    const list = onlyMissed ? rows.filter((r) => !r.covers) : rows;
    return list.slice(0, SHOW_MAX);
  }, [rows, onlyMissed]);

  const domain = useMemo<[number, number]>(() => {
    if (!info || shown.length === 0) return [mu - 2, mu + 2];
    let maxDist = 0;
    for (const r of shown) maxDist = Math.max(maxDist, Math.abs(r.lower - info.mu), Math.abs(r.upper - info.mu));
    const half = maxDist * 1.05 || 1;
    return [info.mu - half, info.mu + half];
  }, [shown, info, mu]);

  const running = useMemo(() => {
    let covered = 0;
    const out: { trial: number; rate: number }[] = [];
    const step = Math.max(1, Math.floor(rows.length / 300));
    rows.forEach((r, i) => {
      if (r.covers) covered += 1;
      if ((i + 1) % step === 0 || i === rows.length - 1) out.push({ trial: i + 1, rate: covered / (i + 1) });
    });
    return out;
  }, [rows]);

  const theoryCrit = twoSidedCritical(confidence, method === "t" ? n - 1 : null);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        每次实验：① 从模拟总体 N(μ, σ²) 中随机抽取 n 件 → ② 计算样本均值 → ③ 构造置信区间 → ④ 判断区间是否覆盖真实均值 μ。所有区间都由真实随机抽样现算，不使用预设数据。
      </Notice>

      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label="总体均值 μ（真实值）" unit="mm" value={mu} min={50} max={150} step={0.1} onChange={setMu} />
          <NumberField label="总体标准差 σ" unit="mm" value={sigma} min={0.1} max={20} step={0.1} onChange={setSigma} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">置信水平</span>
          {LEVELS.map((c) => (
            <Chip key={c} active={confidence === c} onClick={() => setConfidence(c)}>
              {Math.round(c * 100)}%
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">每次抽样</span>
          {SIZES.map((s) => (
            <Chip key={s} active={n === s} onClick={() => setN(s)}>
              {s} 件
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">区间类型</span>
          <Chip active={method === "z"} onClick={() => setMethod("z")}>
            σ 已知：z 区间
          </Chip>
          <Chip active={method === "t"} onClick={() => setMethod("t")}>
            σ 未知：t 区间（用 s）
          </Chip>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">模拟次数</span>
          {REPS.map((r) => (
            <Chip key={r} active={reps === r} onClick={() => setReps(r)}>
              {r} 次
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton variant="primary" onClick={run}>
            <Play className="h-4 w-4" />
            开始模拟 {reps} 次
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRows([]);
              setInfo(null);
            }}
            disabled={rows.length === 0}
          >
            <Trash2 className="h-4 w-4" />
            清空
          </ActionButton>
        </div>
        <p className="text-xs text-[#64748B]">
          当前设置的理论值：临界值 {method === "z" ? "z" : `t(df=${n - 1})`} = {fmt(theoryCrit, 4)}
          {method === "z" ? `，每个区间宽度 = ${fmt(theoreticalZWidth(sigma, n, confidence), 4)} mm（与样本无关）` : "，区间宽度随每次的 s 变化"}
        </p>
      </div>

      {summary && info ? (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
              <p className="mb-2 text-sm font-semibold text-[#1D4ED8]">随机模拟结果</p>
              <div className="grid grid-cols-2 gap-2">
                <StatCard label="总实验次数" value={summary.total} />
                <StatCard label="实际覆盖比例" value={fmtPct(summary.rate, 1)} tone="blue" />
                <StatCard label="覆盖次数" value={summary.covered} tone="green" />
                <StatCard label="未覆盖次数" value={summary.missed} tone="red" />
              </div>
              <p className="mt-2 text-xs text-[#1E3A8A]">平均区间宽度：{fmt(summary.meanWidth, 4)} mm</p>
            </div>
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-sm text-[#166534]">
              <p className="mb-2 font-semibold">理论值（与模拟分开）</p>
              <ul className="space-y-1 tabular-nums">
                <li>理论覆盖率：{Math.round(info.confidence * 100)}%</li>
                <li>
                  期望覆盖次数：{fmt(summary.total * info.confidence, 1)}，期望未覆盖：{fmt(summary.total * (1 - info.confidence), 1)}
                </li>
                <li>
                  覆盖比例的随机波动（±2 个标准差）：{fmtPct(info.confidence - 2 * sdRate, 1)} ～ {fmtPct(Math.min(1, info.confidence + 2 * sdRate), 1)}
                </li>
                <li>
                  本次偏离理论值：{fmt((summary.rate - info.confidence) / sdRate, 2)} 个标准差
                  {Math.abs(summary.rate - info.confidence) <= 2 * sdRate ? "（正常波动）" : "（较少见，可再模拟一次）"}
                </li>
                {info.method === "z" ? <li>理论区间宽度：{fmt(theoreticalZWidth(info.sigma, info.n, info.confidence), 4)} mm</li> : null}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">
                {onlyMissed ? "未覆盖真实均值的区间" : "置信区间"}（显示前 {shown.length} 条，共 {onlyMissed ? summary.missed : summary.total} 条）
              </p>
              <Chip active={onlyMissed} onClick={() => setOnlyMissed((v) => !v)}>
                只看未覆盖的区间
              </Chip>
            </div>
            <p className="mb-2 text-xs text-[#64748B]">
              每一行是一次实验得到的区间（黑点为样本均值）。<span className="font-semibold text-[#2563EB]">蓝色</span>：覆盖了真实均值；
              <span className="font-semibold text-[#DC2626]">红色</span>：未覆盖。绿线为真实均值 μ = {info.mu}。
            </p>
            {shown.length > 0 ? (
              <IntervalStack intervals={shown} mu={info.mu} domain={domain} ariaLabel="多条置信区间与真实均值参考线" />
            ) : (
              <p className="py-6 text-center text-sm text-[#94A3B8]">本次模拟没有未覆盖的区间</p>
            )}
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">累计覆盖比例随实验次数的变化</p>
            <p className="mb-2 text-xs text-[#64748B]">绿色虚线为理论覆盖率；浅绿带是做满 {rows.length} 次时覆盖比例的 ±2 个标准差范围。前几十次波动很大，次数越多曲线越贴近理论值。</p>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={running} margin={{ top: 8, right: 16, left: -4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="trial" type="number" domain={[1, rows.length]} tick={{ fontSize: 10, fill: "#64748B" }} />
                  <YAxis domain={[Math.max(0, info.confidence - 0.2), 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} tick={{ fontSize: 10, fill: "#64748B" }} allowDataOverflow />
                  <Tooltip formatter={(v) => fmtPct(Number(v), 2)} labelFormatter={(l) => `前 ${l} 次`} />
                  <ReferenceArea y1={info.confidence - 2 * sdRate} y2={Math.min(1, info.confidence + 2 * sdRate)} fill="#BBF7D0" fillOpacity={0.4} />
                  <ReferenceLine y={info.confidence} stroke="#16A34A" strokeDasharray="5 4" />
                  <Line dataKey="rate" name="累计覆盖比例" stroke="#2563EB" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      ) : (
        <p className="rounded-lg border border-dashed border-[#CBD5E1] bg-white px-4 py-8 text-center text-sm text-[#64748B]">选择参数后点击「开始模拟」</p>
      )}

      <Notice tone="orange">
        95% 置信水平不是说某一个已经算出的区间有 95% 的概率包含 μ（μ 是固定的，已算出的区间要么包含它，要么不包含）。它的意思是：用同样的方法反复独立抽样，长期来看约 95% 的区间会覆盖真实均值。模拟结果会在理论值附近波动，不保证恰好等于 95%。
      </Notice>
    </div>
  );
}
