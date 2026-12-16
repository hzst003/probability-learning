"use client";

import { useMemo, useState, type ReactNode } from "react";
import { SliderField } from "../../phase03/components/SliderField";
import { QuizBlock } from "../../phase02/components/QuizBlock";
import { DistChart } from "../charts/DistChart";
import { ARENA_QUIZ } from "../data/arenaQuiz";
import {
  binomialMean,
  binomialPmfArray,
  binomialVariance,
  fmtNum,
  geometricMean,
  geometricPmfArray,
  geometricSurvival,
  geometricVariance,
  hypergeomMean,
  hypergeomPmfArray,
  hypergeomVariance,
  pmfTotal,
  poissonMean,
  poissonPmfArray,
  poissonVariance,
  visibleRange,
} from "../utils/discrete";

interface PanelProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  mean: number;
  variance: number;
  checkOk: boolean;
  total: number;
}

function Panel({ title, subtitle, children, mean, variance, checkOk, total }: PanelProps) {
  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
      <div>
        <h4 className="text-base font-semibold text-[#0F172A]">{title}</h4>
        <p className="text-xs leading-5 text-[#64748B]">{subtitle}</p>
      </div>
      {children}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-[#EFF6FF] px-3 py-2">
          <p className="text-xs text-[#1D4ED8]">期望 E(X)</p>
          <p className="font-bold tabular-nums text-[#1E3A8A]">{fmtNum(mean, 3)}</p>
        </div>
        <div className="rounded-lg bg-[#FFF7ED] px-3 py-2">
          <p className="text-xs text-[#9A3412]">方差 D(X)</p>
          <p className="font-bold tabular-nums text-[#9A3412]">{fmtNum(variance, 3)}</p>
        </div>
      </div>
      <p className={`text-xs ${checkOk ? "text-[#166534]" : "text-[#B91C1C]"}`}>
        概率总和 = {Number.isFinite(total) ? total.toFixed(8) : "—"} {checkOk ? "✓" : "（未覆盖全部取值）"}
      </p>
    </section>
  );
}

function BinomialPanel() {
  const [n, setN] = useState(20);
  const [percent, setPercent] = useState(30);
  const p = percent / 100;
  const model = useMemo(() => {
    const pmf = binomialPmfArray(n, p);
    return { pmf, range: visibleRange(pmf, 1e-3), check: pmfTotal(pmf) };
  }, [n, p]);
  const [lo, hi] = model.range;
  return (
    <Panel
      title="① 二项分布 B(n, p)"
      subtitle="固定 n 件产品独立检测，合格（成功）了几件？"
      mean={binomialMean(n, p)}
      variance={binomialVariance(n, p)}
      checkOk={model.check.ok}
      total={model.check.total}
    >
      <SliderField label="检测数量 n" value={n} min={1} max={60} step={1} format={(v) => `${v}`} onChange={setN} />
      <SliderField label="成功概率 p" value={percent} min={0} max={100} step={1} format={(v) => `${v}%`} onChange={setPercent} />
      <DistChart
        labels={Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i))}
        theory={model.pmf.slice(lo, hi + 1)}
        xTitle="成功次数 k"
        height={200}
        ariaLabel="二项分布概率图"
      />
    </Panel>
  );
}

function GeometricPanel() {
  const [percent, setPercent] = useState(30);
  const p = percent / 100;
  const maxK = 15;
  const model = useMemo(() => {
    const pmf = geometricPmfArray(p, maxK);
    const tail = geometricSurvival(p, maxK);
    return { pmf, tail, total: pmf.reduce((a, b) => a + b, 0) + tail };
  }, [p]);
  return (
    <Panel
      title="② 几何分布 G(p)"
      subtitle="不断独立检测，第几次才首次成功？（显示前 15 次）"
      mean={geometricMean(p)}
      variance={geometricVariance(p)}
      checkOk={Math.abs(model.total - 1) < 1e-9}
      total={model.total}
    >
      <SliderField label="成功概率 p" value={percent} min={1} max={100} step={1} format={(v) => `${v}%`} onChange={setPercent} />
      <p className="text-xs leading-5 text-[#64748B]">
        15 次之后才首次成功的概率（图中未显示）：{fmtNum(model.tail, 4)}。总和 = 前 15 项 + 这一项。
      </p>
      <DistChart
        labels={Array.from({ length: maxK }, (_, i) => String(i + 1))}
        theory={model.pmf}
        xTitle="首次成功的次数 k"
        height={200}
        ariaLabel="几何分布概率图"
      />
    </Panel>
  );
}

function HypergeometricPanel() {
  const [N, setN] = useState(50);
  const [K, setK] = useState(15);
  const [n, setNs] = useState(10);
  const kk = Math.min(K, N);
  const nn = Math.min(n, N);
  const params = useMemo(() => ({ N, K: kk, n: nn }), [N, kk, nn]);
  const model = useMemo(() => {
    const pmf = hypergeomPmfArray(params);
    return { pmf, range: visibleRange(pmf, 1e-3), check: pmfTotal(pmf) };
  }, [params]);
  const [lo, hi] = model.range;
  return (
    <Panel
      title="③ 超几何分布 H(N, K, n)"
      subtitle="有限总体不放回抽 n 件，抽到几件目标产品？"
      mean={hypergeomMean(params)}
      variance={hypergeomVariance(params)}
      checkOk={model.check.ok}
      total={model.check.total}
    >
      <SliderField label="总体数量 N" value={N} min={10} max={200} step={1} format={(v) => `${v}`} onChange={setN} />
      <SliderField label="目标产品数 K" value={kk} min={0} max={N} step={1} format={(v) => `${v}`} onChange={setK} />
      <SliderField label="抽样数量 n" value={nn} min={1} max={N} step={1} format={(v) => `${v}`} onChange={setNs} />
      <DistChart
        labels={Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i))}
        theory={model.pmf.slice(lo, hi + 1)}
        xTitle="抽到的目标数 k"
        height={200}
        ariaLabel="超几何分布概率图"
      />
    </Panel>
  );
}

function PoissonPanel() {
  const [lambda, setLambda] = useState(4);
  const model = useMemo(() => {
    const pmf = poissonPmfArray(lambda);
    return { pmf, range: visibleRange(pmf, 1e-3), check: pmfTotal(pmf) };
  }, [lambda]);
  const [lo, hi] = model.range;
  return (
    <Panel
      title="④ 泊松分布 Poisson(λ)"
      subtitle="固定时间区间内，事件发生了几次？"
      mean={poissonMean(lambda)}
      variance={poissonVariance(lambda)}
      checkOk={model.check.ok}
      total={model.check.total}
    >
      <SliderField label="平均次数 λ" value={lambda} min={0.5} max={30} step={0.5} format={(v) => `${v}`} onChange={setLambda} />
      <DistChart
        labels={Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i))}
        theory={model.pmf.slice(lo, hi + 1)}
        xTitle="事件次数 k"
        height={200}
        ariaLabel="泊松分布概率图"
      />
    </Panel>
  );
}

/** 第 30 课：四种离散分布的综合对比实验室 + 知识检查 */
export function DistributionArena() {
  return (
    <div className="space-y-5">
      <p className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-sm leading-7 text-[#1E3A8A]">
        四个实验区同时显示。拖动任意参数，图形、期望、方差与概率总和都会实时更新。观察：二项分布与泊松分布的形状何时相似？几何分布为什么永远是递减的？超几何分布的方差为什么比同条件的二项分布更小？
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <BinomialPanel />
        <GeometricPanel />
        <HypergeometricPanel />
        <PoissonPanel />
      </div>
      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <h4 className="text-base font-semibold text-[#0F172A]">知识检查：根据现实问题选模型，不是辨认公式</h4>
        <QuizBlock exercises={ARENA_QUIZ} />
      </div>
    </div>
  );
}
