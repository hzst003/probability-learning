"use client";

import { useMemo, useState } from "react";
import { Users } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { DensityChart } from "../charts/DensityChart";
import { HistogramChart } from "../charts/HistogramChart";
import {
  clamp,
  countInRange,
  fnum,
  fpct,
  histogram,
  makeDensity,
  sampleUniform,
  sanitizeUniform,
  summarize,
  uniformMean,
  uniformProb,
  uniformVariance,
} from "../utils/continuous";

interface Run {
  values: number[];
  a: number;
  b: number;
}

const BINS = 10;

/** 第 34 课：公交车等待时间实验室 */
export function BusLab() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(10);
  const [c, setC] = useState(2);
  const [d, setD] = useState(6);
  const [run, setRun] = useState<Run | null>(null);

  const params = sanitizeUniform(a, b);
  const model = useMemo(() => makeDensity({ kind: "uniform", a: params.a, b: params.b }), [params.a, params.b]);
  const width = params.b - params.a;

  // 区间选择器：始终限制在 [a, b] 内
  const lo = clamp(Math.min(c, d), params.a, params.b);
  const hi = clamp(Math.max(c, d), params.a, params.b);
  const prob = uniformProb(params.a, params.b, lo, hi);
  const mean = uniformMean(params.a, params.b);
  const variance = uniformVariance(params.a, params.b);

  function simulate(count: number) {
    const values = Array.from({ length: count }, () => sampleUniform(params.a, params.b));
    setRun({ values, a: params.a, b: params.b });
  }

  const staleRun = run !== null && (run.a !== params.a || run.b !== params.b);
  const runStats = useMemo(() => (run ? summarize(run.values) : null), [run]);
  const bins = useMemo(() => (run ? histogram(run.values, run.a, run.b, BINS) : []), [run]);
  const runModel = useMemo(() => (run ? makeDensity({ kind: "uniform", a: run.a, b: run.b }) : null), [run]);
  const hits = run ? countInRange(run.values, lo, hi) : 0;
  const runProb = run ? uniformProb(run.a, run.b, lo, hi) : 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:grid-cols-2">
        <SliderField
          label="最短等待时间 a（分钟）"
          value={a}
          min={0}
          max={9}
          step={0.5}
          format={(v) => `${v.toFixed(1)} 分钟`}
          onChange={(v) => {
            setA(v);
            if (b < v + 1) {
              setB(v + 1);
            }
          }}
        />
        <SliderField
          label="最长等待时间 b（分钟）"
          value={params.b}
          min={1}
          max={20}
          step={0.5}
          format={(v) => `${v.toFixed(1)} 分钟`}
          onChange={(v) => {
            setB(v);
            if (a > v - 1) {
              setA(Math.max(0, v - 1));
            }
          }}
          hint="本课的基本设置：a=0，b=10（每 10 分钟一班车）。"
        />
      </div>

      <DensityChart
        model={model}
        range={[lo, hi]}
        onRangeChange={(na, nb) => {
          setC(na);
          setD(nb);
        }}
        step={0.1}
        xLabel="等待时间 x（分钟）"
        yLabel="密度 f(x)"
        markers={[{ x: mean, label: `E(X)=${fnum(mean, 2)}` }]}
        ariaLabel={`均匀分布 U(${params.a}, ${params.b}) 密度曲线与区间 ${lo.toFixed(1)} 到 ${hi.toFixed(1)} 的矩形面积`}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="选中的等待区间" value={`${fnum(lo, 1)} ~ ${fnum(hi, 1)} 分钟`} tone="blue" />
        <StatCard
          label="矩形面积 = 区间概率"
          value={fnum(prob, 4)}
          tone="green"
          hint={`(${fnum(hi - lo, 1)}) × (1/${fnum(width, 1)}) = ${fpct(prob, 1)}`}
        />
        <StatCard label="平均等待时间 E(X)" value={`${fnum(mean, 3)} 分钟`} tone="slate" hint="(a+b)/2" />
        <StatCard label="方差 D(X)" value={fnum(variance, 4)} tone="slate" hint={`(b−a)²/12，标准差 ${fnum(Math.sqrt(variance), 3)}`} />
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">随机模拟：让乘客随机到达车站</h4>
          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={() => simulate(100)}>
              <Users className="h-4 w-4" />
              模拟 100 名乘客
            </ActionButton>
            <ActionButton variant="primary" onClick={() => simulate(1000)}>
              <Users className="h-4 w-4" />
              模拟 1000 名乘客
            </ActionButton>
          </div>
        </div>

        {run && runStats && runModel ? (
          <div className="space-y-3">
            {staleRun ? (
              <Notice tone="orange">上面的参数 a、b 已经改变；下面仍是旧参数 U({run.a}, {run.b}) 的模拟结果，请重新点击模拟按钮。</Notice>
            ) : null}
            <HistogramChart
              bins={bins}
              theory={runModel.pdf}
              theoryName={`理论均匀密度 1/(b−a)=${fnum(1 / (run.b - run.a), 3)}`}
              highlight={[lo, hi]}
              xTitle="等待时间（分钟，组中心）"
              ariaLabel={`${run.values.length} 名乘客等待时间直方图与理论均匀分布对比`}
            />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard label="模拟人数" value={String(run.values.length)} tone="slate" />
              <StatCard label="模拟平均等待" value={`${fnum(runStats.mean, 3)} 分钟`} tone="orange" hint={`理论 ${fnum(uniformMean(run.a, run.b), 3)}`} />
              <StatCard label="模拟方差" value={fnum(runStats.variance, 3)} tone="orange" hint={`理论 ${fnum(uniformVariance(run.a, run.b), 3)}`} />
              <StatCard
                label={`等待 ${fnum(lo, 1)}~${fnum(hi, 1)} 分钟的人数`}
                value={`${hits} 人`}
                tone="orange"
                hint={`频率 ${fpct(hits / run.values.length, 1)}；理论 ${fpct(runProb, 1)}`}
              />
            </div>
            <p className="text-xs leading-6 text-[#64748B]">
              人数越多，直方图越贴近理论的平坦曲线，模拟频率越接近理论概率。人数很少（如 100 人）时，柱子高低不齐是正常的随机波动。
            </p>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-[#CBD5E1] px-3 py-6 text-center text-sm text-[#64748B]">
            点击上面的按钮，随机生成乘客等待时间，并与理论均匀分布对比。
          </p>
        )}
      </div>

      <Notice tone="orange">
        <RichText text="均匀分布是一个理想化模型：它假设乘客到站时间与发车时刻完全无关。现实中，乘客可能按时刻表出门（等待时间偏短），遇到堵车时班次间隔也会变化，真实的等待时间并不完全均匀。" />
      </Notice>
    </div>
  );
}
