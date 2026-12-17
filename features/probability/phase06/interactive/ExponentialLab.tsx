"use client";

import "katex/dist/katex.min.css";
import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { FlaskConical } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { DensityChart } from "../charts/DensityChart";
import {
  clamp,
  expCdf,
  expConditionalSurvival,
  expMean,
  expPdf,
  expSurvival,
  expVariance,
  fnum,
  fpct,
  makeDensity,
  sampleExponential,
  sanitizeRate,
} from "../utils/continuous";

const PRESET_RATES = [0.25, 0.5, 1] as const;

interface MemoryRun {
  total: number;
  survivedS: number;
  survivedST: number;
  s: number;
  t: number;
  lambda: number;
}

/** 第 35 课：设备故障等待时间模拟器 */
export function ExponentialLab() {
  const [lambda, setLambda] = useState(0.5);
  const [x, setX] = useState(2);
  const [s, setS] = useState(2);
  const [t, setT] = useState(1);
  const [run, setRun] = useState<MemoryRun | null>(null);

  const rate = sanitizeRate(lambda);
  const model = useMemo(() => makeDensity({ kind: "exponential", lambda: rate }), [rate]);
  const [, viewHi] = model.view;
  const xMax = Math.max(2, Math.ceil(viewHi));
  const xv = clamp(x, 0, xMax);

  const fx = expPdf(rate, xv);
  const cdf = expCdf(rate, xv);
  const surv = expSurvival(rate, xv);
  const mean = expMean(rate);
  const variance = expVariance(rate);
  const median = Math.LN2 / rate;

  const sv = clamp(s, 0, 10);
  const tv = clamp(t, 0.1, 10);
  const conditional = expConditionalSurvival(rate, sv, tv);
  const fresh = expSurvival(rate, tv);

  function runMemory() {
    const samples = Array.from({ length: 20000 }, () => sampleExponential(rate));
    const survivedS = samples.filter((value) => value > sv).length;
    const survivedST = samples.filter((value) => value > sv + tv).length;
    setRun({ total: samples.length, survivedS, survivedST, s: sv, t: tv, lambda: rate });
  }

  const runStale = run !== null && (run.s !== sv || run.t !== tv || run.lambda !== rate);

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="选择故障发生率">
          <span className="text-sm text-[#475569]">故障发生率 λ：</span>
          {PRESET_RATES.map((value) => (
            <Chip key={value} active={Math.abs(rate - value) < 1e-9} onClick={() => setLambda(value)}>
              λ={value}
            </Chip>
          ))}
          <Chip active={!PRESET_RATES.some((value) => Math.abs(rate - value) < 1e-9)} onClick={() => setLambda(0.8)}>
            自定义
          </Chip>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <SliderField
            label="故障发生率 λ（次/小时，可自定义）"
            value={rate}
            min={0.05}
            max={3}
            step={0.05}
            format={(v) => v.toFixed(2)}
            onChange={setLambda}
            hint={`平均等待 1/λ = ${fnum(mean, 2)} 小时。λ 越大，故障越频繁，等待越短。`}
          />
          <SliderField
            label="观察时间 x（小时）"
            value={xv}
            min={0}
            max={xMax}
            step={0.05}
            format={(v) => `${v.toFixed(2)} 小时`}
            onChange={setX}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setX(1)}>看 x = 1（1 小时内故障）</ActionButton>
          <ActionButton onClick={() => setX(2)}>看 x = 2（至少运行 2 小时）</ActionButton>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-[#0F172A]">概率密度 f(x)：橙色阴影 = 等待时间超过 x 的概率</h4>
          <DensityChart
            model={model}
            range={[xv, model.support[1]]}
            shadeColor="#FB923C"
            point={{ x: xv, y: fx }}
            xLabel="等待时间 x（小时）"
            yLabel="f(x)"
            minWidth={300}
            formatReadout={(hx) => `x = ${fnum(hx, 2)} 小时，f(x) = ${fnum(expPdf(rate, hx), 4)}`}
            ariaLabel={`指数分布 Exp(${rate}) 的密度曲线，x=${xv} 右侧为超过 x 的概率`}
          />
        </div>
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-[#0F172A]">累积分布函数 F(x) = P(X ≤ x)</h4>
          <DensityChart
            model={model}
            fn={(v) => expCdf(rate, v)}
            yMax={1.05}
            point={{ x: xv, y: cdf }}
            xLabel="时间 x（小时）"
            yLabel="F(x)"
            minWidth={300}
            curveColor="#16A34A"
            formatReadout={(hx) => `x = ${fnum(hx, 2)} 小时，F(x) = ${fnum(expCdf(rate, hx), 4)}`}
            ariaLabel={`指数分布 Exp(${rate}) 的累积分布函数`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="密度 f(x)" value={fnum(fx, 4)} tone="blue" hint="不是概率" />
        <StatCard label="F(x)=P(X≤x)" value={fnum(cdf, 4)} tone="green" hint={`x 小时内发生故障 ${fpct(cdf, 1)}`} />
        <StatCard label="生存概率 P(X>x)" value={fnum(surv, 4)} tone="orange" hint={`至少运行 x 小时 ${fpct(surv, 1)}`} />
        <StatCard label="平均等待 E(X)" value={`${fnum(mean, 3)} 小时`} tone="slate" hint="1/λ" />
        <StatCard label="方差 D(X)" value={fnum(variance, 3)} tone="slate" hint="1/λ²" />
        <StatCard label="中位数" value={`${fnum(median, 3)} 小时`} tone="slate" hint="一半设备在此前故障" />
      </div>
      <p className="text-xs leading-6 text-[#64748B]">
        检查：F(x) + P(X&gt;x) = {fnum(cdf + surv, 6)}（永远等于 1）。
      </p>

      <div className="space-y-4 rounded-xl border border-[#BFDBFE] bg-white p-4">
        <h4 className="text-base font-semibold text-[#1D4ED8]">无记忆性演示：已经运行了 s 小时，还能再运行 t 小时吗？</h4>
        <div className="grid gap-4 md:grid-cols-2">
          <SliderField label="设备已经无故障运行 s" value={sv} min={0} max={10} step={0.5} format={(v) => `${v.toFixed(1)} 小时`} onChange={setS} />
          <SliderField label="接下来再运行 t" value={tv} min={0.5} max={10} step={0.5} format={(v) => `${v.toFixed(1)} 小时`} onChange={setT} />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <StatCard
            label={`已运行 ${sv.toFixed(1)} 小时后，再运行 ${tv.toFixed(1)} 小时的条件概率`}
            value={fnum(conditional, 6)}
            tone="orange"
            hint="P(X>s+t | X>s) = P(X>s+t) / P(X>s)"
          />
          <StatCard
            label={`全新设备运行超过 ${tv.toFixed(1)} 小时的概率`}
            value={fnum(fresh, 6)}
            tone="green"
            hint="P(X>t)"
          />
        </div>
        <div className="overflow-x-auto">
          <BlockMath
            math={`P(X>${sv}+${tv}\\mid X>${sv})=\\dfrac{e^{-${fnum(rate, 2)}\\times${fnum(sv + tv, 1)}}}{e^{-${fnum(rate, 2)}\\times${fnum(sv, 1)}}}=e^{-${fnum(rate, 2)}\\times${fnum(tv, 1)}}=${fnum(fresh, 4)}=P(X>${tv})`}
          />
        </div>
        <Notice tone={Math.abs(conditional - fresh) < 1e-9 ? "green" : "red"}>
          {Math.abs(conditional - fresh) < 1e-9
            ? "两个概率相同：在恒定故障率的指数模型下，设备“已经运行了多久”不影响它接下来能运行多久。"
            : "两个概率不同，请检查参数。"}
        </Notice>

        <div className="flex flex-wrap items-center gap-3">
          <ActionButton variant="primary" onClick={runMemory}>
            <FlaskConical className="h-4 w-4" />
            用 20000 台设备模拟验证
          </ActionButton>
          {run ? (
            <p className="text-sm leading-7 text-[#334155]">
              {runStale ? "（参数已改变，请重新模拟）" : null}
              20000 台设备中有 {run.survivedS} 台运行超过 {run.s.toFixed(1)} 小时；其中又有 {run.survivedST} 台继续运行超过{" "}
              {(run.s + run.t).toFixed(1)} 小时，占比{" "}
              <span className="font-bold text-[#C2410C]">
                {run.survivedS > 0 ? fpct(run.survivedST / run.survivedS, 2) : "—（样本太少）"}
              </span>
              ；理论值 {fpct(expSurvival(run.lambda, run.t), 2)}。
            </p>
          ) : (
            <p className="text-sm text-[#64748B]">点击后，随机生成 20000 个故障等待时间，看“幸存者”的比例是否等于全新设备的比例。</p>
          )}
        </div>

        <Notice tone="orange">
          <RichText text="这是恒定故障率下的理想化模型。真实设备会老化和磨损（运行越久越容易坏），也可能有“早期故障”，这时不能直接使用指数分布。" />
        </Notice>
      </div>
    </div>
  );
}
