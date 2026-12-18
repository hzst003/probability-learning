"use client";

import "katex/dist/katex.min.css";
import { useMemo, useState } from "react";
import { Play, Shuffle } from "lucide-react";
import { InlineMath } from "react-katex";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { DistributionCurve } from "../../phase15/components/DistributionCurve";
import { NumberField } from "../../phase15/components/NumberField";
import { AlphaPicker, KindBadge, Panel, StartHint, StepList, Verdict } from "../components/LabParts";
import {
  oneSampleConclusion,
  oneSampleSteps,
  oneSampleTest,
  simulateUnderNull,
  type NullSimulation,
  type OneSampleInput,
} from "../utils/one-sample-test";
import { alternativeSymbol, DIRECTION_LABEL, fmtP, refPdf, type TestDirection } from "../utils/statistical-distributions";

const DIRECTIONS: TestDirection[] = ["two", "left", "right"];
const DIRECTION_HINT: Record<TestDirection, string> = {
  two: "关心“是否偏离标准”（过长、过短都不行）",
  left: "只关心“是否偏短”",
  right: "只关心“是否偏长”",
};

const DEFAULT: OneSampleInput = { mu0: 100, xbar: 100.4, s: 2, sigma: 2, sigmaKnown: true, n: 100, alpha: 0.05, direction: "two" };

/** 第 81 课：产品质量达标检测器 */
export function OneSampleTestLab() {
  const [input, setInput] = useState<OneSampleInput>(DEFAULT);
  const [tested, setTested] = useState<OneSampleInput | null>(null);
  const [sim, setSim] = useState<{ key: string; result: NullSimulation } | null>(null);

  const set = <K extends keyof OneSampleInput>(key: K, value: OneSampleInput[K]) => setInput((prev) => ({ ...prev, [key]: value }));
  const dirty = tested !== null && JSON.stringify(tested) !== JSON.stringify(input);
  const active = tested;
  const res = useMemo(() => (active ? oneSampleTest(active) : null), [active]);
  const key = JSON.stringify(active);
  const simResult = sim && sim.key === key ? sim.result : null;

  const histogram = useMemo(() => {
    if (!simResult || !res || !res.ok) return null;
    const span = Math.max(4, Math.min(8, Math.abs(res.stat) + 0.6));
    const bins = 40;
    const width = (2 * span) / bins;
    const counts = new Array<number>(bins).fill(0);
    for (const s of simResult.stats) {
      if (s < -span || s >= span) continue;
      counts[Math.floor((s + span) / width)] += 1;
    }
    return counts.map((c, i) => ({ center: -span + (i + 0.5) * width, density: c / (simResult.reps * width) }));
  }, [simResult, res]);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField label="标准长度 μ₀" unit="mm" value={input.mu0} min={-1e6} max={1e6} step={0.1} onChange={(v) => set("mu0", v)} />
          <NumberField label="样本平均长度 x̄" unit="mm" value={input.xbar} min={-1e6} max={1e6} step={0.01} onChange={(v) => set("xbar", v)} />
          <NumberField label="样本数量 n" unit="1 ～ 10000" value={input.n} min={1} max={10000} integer onChange={(v) => set("n", v)} />
          <NumberField
            label="总体标准差 σ（已知时使用）"
            unit="mm"
            value={input.sigma}
            min={0}
            max={1000}
            step={0.1}
            disabled={!input.sigmaKnown}
            onChange={(v) => set("sigma", v)}
          />
          <NumberField
            label="样本标准差 s（σ 未知时使用）"
            unit="mm"
            value={input.s}
            min={0}
            max={1000}
            step={0.1}
            disabled={input.sigmaKnown}
            onChange={(v) => set("s", v)}
          />
          <div className="text-sm text-[#334155]">
            <span>总体标准差是否已知？</span>
            <div className="mt-1 flex flex-wrap gap-2">
              <Chip active={input.sigmaKnown} onClick={() => set("sigmaKnown", true)}>
                已知 → z 检验
              </Chip>
              <Chip active={!input.sigmaKnown} onClick={() => set("sigmaKnown", false)}>
                未知 → t 检验
              </Chip>
            </div>
          </div>
        </div>
        <AlphaPicker alpha={input.alpha} onChange={(a) => set("alpha", a)} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">检验方向</span>
          {DIRECTIONS.map((d) => (
            <Chip key={d} active={input.direction === d} onClick={() => set("direction", d)}>
              {DIRECTION_LABEL[d]}
            </Chip>
          ))}
          <span className="text-xs text-[#64748B]">{DIRECTION_HINT[input.direction]}（应在看数据前确定）</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton variant="primary" onClick={() => setTested({ ...input })}>
            <Play className="h-4 w-4" />
            开始检验
          </ActionButton>
          <ActionButton
            onClick={() => {
              setInput(DEFAULT);
              setTested(DEFAULT);
            }}
          >
            恢复教材案例
          </ActionButton>
          {dirty ? <span className="text-xs font-medium text-[#B45309]">参数已修改，点击“开始检验”更新结果</span> : null}
        </div>
      </div>

      {!res ? (
        <StartHint>设置好参数后，点击“开始检验”。</StartHint>
      ) : !res.ok ? (
        <Notice tone="red">{res.message}</Notice>
      ) : active ? (
        <>
          <Panel>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-[#0F172A]">
              <span>
                原假设 <InlineMath math={`H_0:\\mu=${fmt(active.mu0, 2)}`} />
              </span>
              <span>
                备择假设 <InlineMath math={`H_1:\\mu${alternativeSymbol(active.direction)}${fmt(active.mu0, 2)}`} />
              </span>
              <span className="text-xs text-[#64748B]">
                {DIRECTION_LABEL[active.direction]} · {res.method === "z" ? "z 检验（σ 已知）" : `t 检验（σ 未知，自由度 ${res.df}）`}
              </span>
            </div>
          </Panel>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="样本均值 x̄" value={`${fmt(active.xbar, 3)} mm`} hint={`与标准相差 ${fmt(res.diff, 3)} mm`} />
            <StatCard label="标准误 SE" value={fmt(res.se, 4)} hint={`${res.method === "z" ? "σ" : "s"}/√n = ${fmt(res.sd, 3)}/√${active.n}`} />
            <StatCard label={`检验统计量 ${res.method}`} value={fmt(res.stat, 4)} tone="blue" />
            <StatCard label="P 值" value={fmtP(res.p)} tone="blue" hint={<KindBadge kind="theory" />} />
            <StatCard
              label="临界值"
              value={
                active.direction === "two"
                  ? `±${fmt(res.critical.upper ?? Number.NaN, 4)}`
                  : fmt((active.direction === "right" ? res.critical.upper : res.critical.lower) ?? Number.NaN, 4)
              }
              tone="red"
            />
            <StatCard label="显著性水平 α" value={active.alpha.toFixed(2)} />
            <StatCard
              label={`${Math.round((1 - active.alpha) * 100)}% 置信区间`}
              value={`[${fmt(res.ci[0], 3)}, ${fmt(res.ci[1], 3)}]`}
              hint="总体平均长度的可信范围"
            />
            <StatCard
              label="统计决策"
              value={res.reject ? "拒绝 H₀" : "不拒绝 H₀"}
              tone={res.reject ? "red" : "green"}
              hint={res.reject ? "P ≤ α，统计量落入拒绝域" : "P > α，统计量不在拒绝域"}
            />
          </div>

          <Panel title={`${res.method === "z" ? "标准正态分布" : `t 分布（自由度 ${res.df}）`}：中心、检验统计量、拒绝域与 P 值`}>
            <DistributionCurve
              df={res.df}
              stat={res.stat}
              critical={res.critical}
              pDirection={active.direction}
              statLabel={`${res.method} = ${fmt(res.stat, 3)}`}
              ariaLabel="单样本检验的参考分布、拒绝域与 P 值"
            />
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
              <span>曲线中心 0：H₀ 成立（μ = {fmt(active.mu0, 2)}）时统计量最可能的位置</span>
              <span>
                <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-[#2563EB]/35 align-middle" />
                P 值尾部面积 = {fmtP(res.p)}
              </span>
              <span>
                <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-[#FCA5A5] align-middle" />
                拒绝域（面积 α = {active.alpha}）
              </span>
            </div>
          </Panel>

          <Panel title="逐步计算（由当前参数实时生成）">
            <StepList steps={oneSampleSteps(active, res)} />
          </Panel>

          <Verdict reject={res.reject}>
            <p className="font-semibold">结论</p>
            <p>{oneSampleConclusion(active, res)}</p>
            <p className="mt-1 text-xs">
              标准化差异 d = (x̄ − μ₀)/{res.method === "z" ? "σ" : "s"} = {fmt(res.effect, 3)}：
              {Math.abs(res.effect) < 0.2 ? "差异相对于产品波动很小，" : Math.abs(res.effect) < 0.5 ? "差异相对于产品波动属于小到中等，" : "差异相对于产品波动较大，"}
              统计显著只说明“不太像随机误差”，不代表差异一定大到影响使用。
            </p>
          </Verdict>

          {res.warnings.map((w) => (
            <Notice key={w} tone="orange">
              {w}
            </Notice>
          ))}

          <Panel
            title={
              <span className="flex flex-wrap items-center gap-2">
                模拟验证：假如 H₀ 真的成立 <KindBadge kind="simulation" />
              </span>
            }
          >
            <p className="text-sm leading-7 text-[#475569]">
              让计算机在 μ = {fmt(active.mu0, 2)}、标准差 = {fmt(res.sd, 3)} 的正态总体中，重复抽取 2000 次、每次 {Math.min(active.n, 2000)} 件产品，
              每次都计算 {res.method} 值。看看“和当前一样极端”的结果出现的比例，是否接近理论 P 值。
            </p>
            <div className="mt-2">
              <ActionButton onClick={() => setSim({ key, result: simulateUnderNull(active, res, 2000, createRng(randomSeed())) })}>
                <Shuffle className="h-4 w-4" />
                {simResult ? "重新模拟 2000 次" : "模拟 2000 次抽样"}
              </ActionButton>
            </div>
            {simResult && histogram ? (
              <div className="mt-3 space-y-2">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <StatCard label="理论 P 值" value={fmtP(res.p)} tone="blue" hint={<KindBadge kind="theory" />} />
                  <StatCard label="模拟“同样极端”比例" value={fmt(simResult.extremeRate, 4)} tone="orange" hint={<KindBadge kind="simulation" />} />
                  <StatCard label="理论第一类错误率 α" value={active.alpha.toFixed(2)} tone="blue" hint={<KindBadge kind="theory" />} />
                  <StatCard label="模拟拒绝比例" value={fmt(simResult.rejectRate, 4)} tone="orange" hint={<KindBadge kind="simulation" />} />
                </div>
                <SimHistogram bins={histogram} df={res.df} stat={res.stat} />
                <p className="text-xs leading-6 text-[#64748B]">
                  灰色柱：2000 次模拟统计量的频率密度（随机，每次略有不同）；蓝色曲线：理论分布。模拟比例与理论值的差异来自随机误差，次数越多越接近。
                </p>
              </div>
            ) : null}
          </Panel>
        </>
      ) : null}
    </div>
  );
}

function SimHistogram({ bins, df, stat }: { bins: { center: number; density: number }[]; df: number | null; stat: number }) {
  const W = 640;
  const H = 200;
  const span = -bins[0].center + (bins[1].center - bins[0].center) / 2;
  const width = bins[1].center - bins[0].center;
  const yMax = Math.max(refPdf(0, df), ...bins.map((b) => b.density)) * 1.1;
  const sx = (x: number) => 16 + ((x + span) / (2 * span)) * (W - 32);
  const sy = (y: number) => H - 24 - (y / yMax) * (H - 40);
  const curve = Array.from({ length: 201 }, (_, i) => {
    const x = -span + (2 * span * i) / 200;
    return `${i === 0 ? "M" : "L"}${sx(x).toFixed(1)},${sy(refPdf(x, df)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="H₀ 成立时模拟统计量的直方图与理论分布">
      {bins.map((b) => (
        <rect
          key={b.center}
          x={sx(b.center - width / 2)}
          y={sy(b.density)}
          width={Math.max(0, sx(b.center + width / 2) - sx(b.center - width / 2) - 1)}
          height={Math.max(0, H - 24 - sy(b.density))}
          fill="#CBD5E1"
        />
      ))}
      <path d={curve} fill="none" stroke="#1D4ED8" strokeWidth={2} />
      <line x1={16} y1={H - 24} x2={W - 16} y2={H - 24} stroke="#94A3B8" />
      {Math.abs(stat) <= span ? (
        <g>
          <line x1={sx(stat)} y1={12} x2={sx(stat)} y2={H - 24} stroke="#0F172A" strokeWidth={2} />
          <text x={sx(stat)} y={10} textAnchor="middle" fontSize={11} fill="#0F172A">
            观测值 {fmt(stat, 2)}
          </text>
        </g>
      ) : null}
      {[-4, -2, 0, 2, 4].filter((t) => Math.abs(t) <= span).map((t) => (
        <text key={t} x={sx(t)} y={H - 8} textAnchor="middle" fontSize={11} fill="#64748B">
          {t}
        </text>
      ))}
    </svg>
  );
}
