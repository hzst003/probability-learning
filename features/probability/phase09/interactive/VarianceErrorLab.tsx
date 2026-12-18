"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Shuffle } from "lucide-react";
import { NumberField } from "../../phase07/components/NumberField";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { ContributionChart } from "../../phase08/charts/ContributionChart";
import { HistogramPlot } from "../../phase08/charts/HistogramPlot";
import { fmt, fmtSigned, histogram, niceAxis, randomSeed, roundTo } from "../../phase08/utils/stats";
import { PairScatter } from "../charts/PairScatter";
import {
  binCountFor,
  calculateCombinedVariance,
  calculateCorrelation,
  calculateCovariance,
  calculateStd,
  calculateVariance,
  covarianceFromCorrelation,
  describeCorrelation,
  generatePairs,
} from "../utils/moments";

interface Params {
  meanA: number;
  meanB: number;
  sdA: number;
  sdB: number;
  rho: number;
}

const DEFAULTS: Params = { meanA: 0.2, meanB: -0.1, sdA: 0.5, sdB: 0.3, rho: 0.8 };
const PRESETS: { id: string; label: string; rho: number; note: string }[] = [
  { id: "pos", label: "正相关（ρ = +0.8）", rho: 0.8, note: "两个误差倾向于同方向变化：一个偏大时另一个也偏大。" },
  { id: "zero", label: "无相关（ρ = 0）", rho: 0, note: "两个误差没有线性共同变化。" },
  { id: "neg", label: "负相关（ρ = −0.8）", rho: -0.8, note: "一个误差增加时，另一个倾向于减少。" },
];
const SAMPLE_COUNT = 2000;
const COLOR_A = "#2563EB";
const COLOR_B = "#0EA5E9";
const COLOR_TOTAL = "#F97316";

/** 第 47 课：多种生产误差叠加 */
export function VarianceErrorLab() {
  const [p, setP] = useState<Params>(DEFAULTS);
  const [seed, setSeed] = useState(47);

  function update<K extends keyof Params>(key: K, value: number) {
    setP((prev) => ({ ...prev, [key]: value }));
  }

  const sample = useMemo(
    () => generatePairs(SAMPLE_COUNT, p.rho, { meanX: p.meanA, sdX: p.sdA, meanY: p.meanB, sdY: p.sdB }, seed),
    [p, seed],
  );
  const total = useMemo(() => sample.xs.map((x, i) => x + sample.ys[i]), [sample]);

  // 样本实测（总体口径，分母 N）
  const varA = calculateVariance(sample.xs) ?? 0;
  const varB = calculateVariance(sample.ys) ?? 0;
  const cov = calculateCovariance(sample.xs, sample.ys) ?? 0;
  const varTotal = calculateVariance(total) ?? 0;
  const sdTotal = calculateStd(total) ?? 0;
  const measuredRho = calculateCorrelation(sample.xs, sample.ys);
  // 公式：Var(X+Y)=Var(X)+Var(Y)+2Cov(X,Y)
  const formulaTotal = calculateCombinedVariance(varA, varB, cov);
  const naive = varA + varB;
  const rhoInfo = describeCorrelation(measuredRho);
  const theoryCov = covarianceFromCorrelation(p.rho, p.sdA, p.sdB);

  // 三张分布图使用同一条横轴，便于比较宽窄
  const all = [...sample.xs, ...sample.ys, ...total];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const axis = niceAxis(lo, hi, 7);
  const domainLo = axis.domain[0] === axis.domain[1] ? axis.domain[0] - 0.5 : axis.domain[0];
  const domainHi = axis.domain[0] === axis.domain[1] ? axis.domain[1] + 0.5 : axis.domain[1];
  const bins = binCountFor(SAMPLE_COUNT);
  const histA = useMemo(() => histogram(sample.xs, domainLo, domainHi, bins), [sample.xs, domainLo, domainHi, bins]);
  const histB = useMemo(() => histogram(sample.ys, domainLo, domainHi, bins), [sample.ys, domainLo, domainHi, bins]);
  const histT = useMemo(() => histogram(total, domainLo, domainHi, bins), [total, domainLo, domainHi, bins]);

  // 不同相关程度下的总方差对比（σA、σB 取当前值）
  const rhoList = [-1, -0.5, 0, 0.5, 1];
  const compare = [
    ...rhoList.map((r) => ({
      label: `ρ=${r > 0 ? "+" : r < 0 ? "−" : ""}${Math.abs(r)}`,
      value: calculateCombinedVariance(p.sdA ** 2, p.sdB ** 2, covarianceFromCorrelation(r, p.sdA, p.sdB)),
      color: "#F97316",
    })),
    { label: `当前 ρ=${fmt(p.rho, 2)}`, value: formulaTotal, color: COLOR_A },
  ];

  const matches = Math.abs(formulaTotal - varTotal) < 1e-9 * Math.max(1, varTotal);
  const subsample = 240;
  const stride = Math.max(1, Math.floor(SAMPLE_COUNT / subsample));
  const scatterX = sample.xs.filter((_, i) => i % stride === 0);
  const scatterY = sample.ys.filter((_, i) => i % stride === 0);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: COLOR_A }} />
            设备 A 的加工误差 X
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField label="平均误差 μ_A" value={p.meanA} min={-5} max={5} unit="mm" onCommit={(v) => update("meanA", v)} rangeMessage="请输入 −5~5 的数" />
            <NumberField label="标准差 σ_A" value={p.sdA} min={0} max={5} unit="mm" onCommit={(v) => update("sdA", v)} rangeMessage="请输入 0~5 的数（标准差不能为负）" />
          </div>
        </div>
        <div className="space-y-3 rounded-xl border border-[#BAE6FD] bg-white p-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: COLOR_B }} />
            设备 B 的加工误差 Y
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField label="平均误差 μ_B" value={p.meanB} min={-5} max={5} unit="mm" onCommit={(v) => update("meanB", v)} rangeMessage="请输入 −5~5 的数" />
            <NumberField label="标准差 σ_B" value={p.sdB} min={0} max={5} unit="mm" onCommit={(v) => update("sdB", v)} rangeMessage="请输入 0~5 的数（标准差不能为负）" />
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="text-sm font-semibold text-[#0F172A]">两个误差之间的相关程度 ρ</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="相关程度预设">
          {PRESETS.map((preset) => (
            <Chip key={preset.id} active={Math.abs(p.rho - preset.rho) < 1e-9} onClick={() => update("rho", preset.rho)}>
              {preset.label}
            </Chip>
          ))}
        </div>
        <SliderField
          label="拖动调整相关程度 ρ（−1 完全反向，+1 完全同向）"
          value={p.rho}
          min={-1}
          max={1}
          step={0.05}
          format={(v) => (Math.abs(v) < 1e-9 ? "0.00" : fmtSigned(roundTo(v, 2), 2))}
          onChange={(v) => update("rho", roundTo(v, 2))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed(randomSeed())}>
            <Shuffle className="h-4 w-4" />
            重新抽样 {SAMPLE_COUNT} 组数据
          </ActionButton>
          <ActionButton
            onClick={() => {
              setP(DEFAULTS);
              setSeed(47);
            }}
          >
            <RotateCcw className="h-4 w-4" />
            恢复默认
          </ActionButton>
        </div>
        <p className="text-xs leading-5 text-[#64748B]">
          {PRESETS.find((x) => Math.abs(x.rho - p.rho) < 1e-9)?.note ?? "自定义相关程度。"} 模拟数据由 ρ 直接生成并满足：样本相关系数 = 设定值，因此图表与数字都随 ρ 真实变化，而不是只改文字。
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="A 的方差 Var(X)" tone="blue" value={`${fmt(varA, 4)} mm²`} hint={`σ_A² = ${fmt(p.sdA, 3)}²`} />
        <StatCard label="B 的方差 Var(Y)" tone="blue" value={`${fmt(varB, 4)} mm²`} hint={`σ_B² = ${fmt(p.sdB, 3)}²`} />
        <StatCard label="协方差 Cov(X,Y)" tone={cov > 1e-12 ? "green" : cov < -1e-12 ? "red" : "slate"} value={`${fmt(cov, 4)} mm²`} hint={`理论 ρσ_Aσ_B = ${fmt(theoryCov, 4)}`} />
        <StatCard label="总误差方差 Var(X+Y)" tone="orange" value={`${fmt(varTotal, 4)} mm²`} hint="样本数据直接算出" />
        <StatCard label="总误差标准差 σ" tone="orange" value={`${fmt(sdTotal, 4)} mm`} hint={`平均总误差 ${fmt(p.meanA + p.meanB, 2)} mm`} />
      </div>

      <div className="space-y-2 rounded-xl border border-[#FED7AA] bg-white p-4 text-sm leading-7 text-[#334155]">
        <p className="font-semibold text-[#9A3412]">公式代入：Var(X+Y) = Var(X) + Var(Y) + 2·Cov(X,Y)</p>
        <p className="tabular-nums">
          = {fmt(varA, 4)} + {fmt(varB, 4)} + 2 × ({fmt(cov, 4)}) = <span className="font-bold text-[#9A3412]">{fmt(formulaTotal, 4)}</span> mm²
          <span className={matches ? " ml-2 text-[#166534]" : " ml-2 text-[#991B1B]"}>
            {matches ? "（与样本数据直接计算的总方差一致）" : "（与样本数据不一致，请检查）"}
          </span>
        </p>
        <p className="tabular-nums">
          若错误地忽略协方差：Var(X)+Var(Y) = {fmt(naive, 4)} mm²，与正确值相差 {fmtSigned(formulaTotal - naive, 4)} mm²（正确的总标准差 {fmt(sdTotal, 4)} mm，而不是 σ_A+σ_B = {fmt(p.sdA + p.sdB, 4)} mm）。
        </p>
        <p>
          样本实测相关系数：
          <span className="font-semibold">{measuredRho === null ? "无法计算（某一方标准差为 0）" : fmt(measuredRho, 3)}</span>（{rhoInfo.label}）。
        </p>
      </div>

      {p.sdA === 0 || p.sdB === 0 ? (
        <Notice tone="orange">有一个标准差为 0：这台设备的误差恒定，没有波动，协方差必然为 0，此时总方差就等于另一台设备的方差。</Notice>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">① 设备 A 的误差分布</p>
          <HistogramPlot
            bins={histA}
            mode="count"
            lines={[{ x: p.meanA, label: `μ_A ${fmt(p.meanA, 2)}`, color: "#1E3A8A", position: "insideTopLeft" }]}
            barColor={() => COLOR_A}
            xTitle="A 的误差 X（mm）"
            height={240}
            ariaLabel="设备 A 的误差分布直方图"
          />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">② 设备 B 的误差分布</p>
          <HistogramPlot
            bins={histB}
            mode="count"
            lines={[{ x: p.meanB, label: `μ_B ${fmt(p.meanB, 2)}`, color: "#075985", position: "insideTopLeft" }]}
            barColor={() => COLOR_B}
            xTitle="B 的误差 Y（mm）"
            height={240}
            ariaLabel="设备 B 的误差分布直方图"
          />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">③ 总误差 X+Y 的分布（三张图横轴相同，便于比较宽窄）</p>
          <HistogramPlot
            bins={histT}
            mode="count"
            lines={[{ x: p.meanA + p.meanB, label: `平均 ${fmt(p.meanA + p.meanB, 2)}`, color: "#9A3412", position: "insideTopLeft" }]}
            barColor={() => COLOR_TOTAL}
            xTitle="总误差 X+Y（mm）"
            height={240}
            ariaLabel="总误差分布直方图"
          />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">④ A、B 误差的共同变化（{scatterX.length} 个抽样点）</p>
          <PairScatter
            xs={scatterX}
            ys={scatterY}
            xLabel="A 的误差 X（mm）"
            yLabel="B 的误差 Y（mm）"
            digits={2}
            showMeans
            pointRadius={3.2}
            height={300}
            badge={measuredRho === null ? "ρ 无法计算" : `ρ = ${fmt(measuredRho, 2)}`}
            ariaLabel="设备 A 与设备 B 误差散点图"
          />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#0F172A]">⑤ 不同相关程度下的总方差对比（σ_A、σ_B 取上面的当前值）</p>
        <ContributionChart
          data={compare}
          total={naive}
          totalLabel="忽略协方差 Var(X)+Var(Y)"
          unit="mm²"
          yTitle="总误差方差（mm²）"
          digits={3}
          height={300}
          valueName="总误差方差"
          ariaLabel="不同相关程度下的总方差对比图"
        />
        <p className="text-xs text-[#64748B]">橙色柱子：把 ρ 改成 −1、−0.5、0、0.5、1 时的 Var(X+Y)；蓝色柱子：当前设置。蓝色虚线是错误的“直接相加”结果，只有 ρ=0 的柱子与它一样高。</p>
      </div>
    </div>
  );
}
