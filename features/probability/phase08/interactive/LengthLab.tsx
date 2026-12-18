"use client";

import { useMemo, useState } from "react";
import { Factory, Plus, RotateCcw } from "lucide-react";
import { NumberField } from "../../phase07/components/NumberField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { HistogramPlot, type VLine } from "../charts/HistogramPlot";
import { RunningAverageChart } from "../charts/RunningAverageChart";
import {
  downsampleSeries,
  fmt,
  fmtSigned,
  histogram,
  mean,
  randomSeed,
  runningMeans,
  uniformMean,
  uniformSamples,
} from "../utils/stats";

const COUNTS = [10, 50, 100, 500, 1000] as const;
const ADD_STEP = 50;
const MAX_SAMPLES = 5000;
const MIN_WIDTH = 0.2;
const LIMIT_LO = 50;
const LIMIT_HI = 150;
const BINS = 20;
const PREVIEW = 12;
const INITIAL_SEED = 20260541;

/** 第 43 课：产品长度检测（均匀分布 U(a,b)） */
export function LengthLab() {
  const [lo, setLo] = useState(99);
  const [hi, setHi] = useState(101);
  const [target, setTarget] = useState(100);
  const [count, setCount] = useState<number>(50);
  const [seed, setSeed] = useState(INITIAL_SEED);
  const [mode, setMode] = useState<"density" | "count">("density");

  const widthOk = hi - lo >= MIN_WIDTH - 1e-9;
  const theoryMean = uniformMean(lo, hi);

  const samples = useMemo(() => (widthOk ? uniformSamples(lo, hi, count, seed) : []), [widthOk, lo, hi, count, seed]);
  const sampleMean = mean(samples);
  const means = useMemo(() => runningMeans(samples), [samples]);
  const points = useMemo(() => downsampleSeries(means), [means]);
  const binWidth = widthOk ? (hi - lo) / BINS : 1;
  const bins = useMemo(
    () => (widthOk ? histogram(samples, lo - 2 * binWidth, hi + 2 * binWidth, BINS + 4) : []),
    [widthOk, samples, lo, hi, binWidth],
  );

  const meanAbsError = samples.length > 0 ? mean(samples.map((x) => Math.abs(x - target))) : 0;
  const signedError = sampleMean - target;
  const gap = sampleMean - theoryMean;

  const lines: VLine[] = [
    { x: theoryMean, label: "理论期望", color: "#16A34A", position: "insideTopLeft" },
    { x: sampleMean, label: "样本平均", color: "#2563EB", position: "insideTopRight" },
    { x: target, color: "#64748B", dashed: true },
  ];

  function generateProducts() {
    setSeed(randomSeed());
  }

  function addSamples() {
    setCount((c) => Math.min(MAX_SAMPLES, c + ADD_STEP));
  }

  function resetAll() {
    setLo(99);
    setHi(101);
    setTarget(100);
    setCount(50);
    setSeed(INITIAL_SEED);
    setMode("density");
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="col-span-2 text-sm font-semibold text-[#0F172A]">① 产品长度的取值范围 X ~ U(最小, 最大)</p>
            <NumberField
              label="最小长度"
              value={lo}
              min={LIMIT_LO}
              max={LIMIT_HI}
              onCommit={setLo}
              unit="mm"
              rangeMessage={`请输入 ${LIMIT_LO}~${LIMIT_HI} 之间的数`}
            />
            <NumberField
              label="最大长度"
              value={hi}
              min={LIMIT_LO}
              max={LIMIT_HI}
              onCommit={setHi}
              unit="mm"
              rangeMessage={`请输入 ${LIMIT_LO}~${LIMIT_HI} 之间的数`}
            />
            <div className="col-span-2">
              <NumberField
                label="产品目标长度"
                value={target}
                min={LIMIT_LO}
                max={LIMIT_HI}
                onCommit={setTarget}
                unit="mm"
                hint="目标长度只用来计算“平均误差”，不影响随机生成。"
                rangeMessage={`请输入 ${LIMIT_LO}~${LIMIT_HI} 之间的数`}
              />
            </div>
            {!widthOk ? (
              <div className="col-span-2">
                <Notice tone="red">最大长度必须比最小长度至少大 {MIN_WIDTH} mm，否则无法构成长度区间。请修改上面的数值。</Notice>
              </div>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#0F172A]">② 抽样数量（件）</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="抽样数量">
              {COUNTS.map((c) => (
                <Chip key={c} active={count === c} onClick={() => setCount(c)}>
                  {c}
                </Chip>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={generateProducts} disabled={!widthOk}>
              <Factory className="h-4 w-4" />
              生成产品
            </ActionButton>
            <ActionButton onClick={addSamples} disabled={!widthOk || count >= MAX_SAMPLES}>
              <Plus className="h-4 w-4" />
              增加样本（+{ADD_STEP}）
            </ActionButton>
            <ActionButton onClick={resetAll}>
              <RotateCcw className="h-4 w-4" />
              恢复默认
            </ActionButton>
          </div>
          <p className="text-xs leading-5 text-[#64748B]">
            「生成产品」会重新随机生成一批测量数据；「增加样本」会在已有数据后面继续增加产品，已有的数据不会改变。
          </p>
        </div>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <StatCard label="理论平均长度 E(X) = (最小 + 最大) ÷ 2" tone="blue" value={widthOk ? `(${fmt(lo, 2)} + ${fmt(hi, 2)}) ÷ 2 = ${fmt(theoryMean, 3)} mm` : "—"} />
            <StatCard label="实际样本平均长度" tone="green" value={widthOk ? `${fmt(sampleMean, 3)} mm` : "—"} hint={`样本数量：${samples.length} 件`} />
            <StatCard label="样本平均 − 理论期望" tone="orange" value={widthOk ? `${fmtSigned(gap, 3)} mm` : "—"} hint="样本越多，这个差通常越小" />
            <StatCard
              label="平均误差（样本平均 − 目标长度）"
              tone={Math.abs(signedError) < 0.05 ? "green" : "red"}
              value={widthOk ? `${fmtSigned(signedError, 3)} mm` : "—"}
              hint={widthOk ? `平均绝对误差 ${fmt(meanAbsError, 3)} mm` : undefined}
            />
          </div>

          {widthOk ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">随机生成的产品长度（前 {Math.min(PREVIEW, samples.length)} 件）</p>
              <ul className="grid grid-cols-2 gap-1.5 text-xs tabular-nums sm:grid-cols-3 lg:grid-cols-4">
                {samples.slice(0, PREVIEW).map((x, i) => (
                  <li key={i} className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-[#334155]">
                    <span className="text-[#94A3B8]">#{i + 1}</span> {fmt(x, 3)} mm
                  </li>
                ))}
              </ul>
              {samples.length > PREVIEW ? <p className="text-xs text-[#64748B]">……共 {samples.length} 件，下方图表使用全部数据。</p> : null}
            </div>
          ) : null}
        </div>
      </div>

      {widthOk ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">产品长度分布直方图与理论密度曲线</p>
              <div className="ml-auto flex gap-2" role="group" aria-label="纵轴含义">
                <Chip active={mode === "density"} onClick={() => setMode("density")}>
                  频率密度 + 理论密度
                </Chip>
                <Chip active={mode === "count"} onClick={() => setMode("count")}>
                  频数
                </Chip>
              </div>
            </div>
            <HistogramPlot
              bins={bins}
              mode={mode}
              lines={lines}
              uniformTheory={{ a: lo, b: hi }}
              xTitle="产品长度（mm，组中心）"
              ariaLabel="产品长度直方图、理论密度曲线与平均值参考线"
            />
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#475569]">
              <li className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-4 rounded-sm bg-[#60A5FA]" /> 样本直方图
              </li>
              <li className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-[#F59E0B]" /> 理论密度 f(x)=1/(b−a)={fmt(1 / (hi - lo), 3)}
              </li>
              <li className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-[#16A34A]" /> 理论平均 {fmt(theoryMean, 2)}
              </li>
              <li className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-[#2563EB]" /> 样本平均 {fmt(sampleMean, 3)}
              </li>
              <li className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t border-dashed border-[#64748B]" /> 目标长度 {fmt(target, 2)}
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#0F172A]">样本平均值变化曲线：样本越多，越接近理论期望</p>
            <RunningAverageChart
              points={points}
              expected={theoryMean}
              maxN={samples.length}
              xScale={samples.length >= 100 ? "log" : "linear"}
              unit="mm"
              xTitle="已检测的产品数量"
              seriesName="样本平均长度"
              referenceName="理论期望"
              ariaLabel="样本平均长度变化曲线与理论期望参考线"
              height={260}
            />
          </div>

          <Notice tone={Math.abs(gap) <= (hi - lo) * 0.05 ? "green" : "orange"}>
            理论期望是区间中点 {fmt(theoryMean, 3)} mm。当前 {samples.length} 件产品的样本平均为 {fmt(sampleMean, 3)} mm，相差 {fmt(Math.abs(gap), 3)} mm。
            {Math.abs(theoryMean - target) > 1e-9
              ? ` 注意：理论平均长度比目标长度 ${fmt(target, 2)} mm ${theoryMean > target ? "长" : "短"} ${fmt(Math.abs(theoryMean - target), 3)} mm，这是系统性偏差，增加样本也不会消除。`
              : " 理论平均长度正好等于目标长度，说明加工没有系统性偏差，只有随机误差。"}
          </Notice>
        </div>
      ) : null}
    </div>
  );
}
