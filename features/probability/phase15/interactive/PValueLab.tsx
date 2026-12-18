"use client";

import "katex/dist/katex.min.css";
import { useState } from "react";
import { BlockMath, InlineMath } from "react-katex";
import { Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { fmt } from "../../phase14/utils/statistics";
import { DistributionCurve } from "../components/DistributionCurve";
import { NumberField } from "../components/NumberField";
import { alternativeSymbol, DIRECTION_LABEL, runTest, type TestDirection } from "../utils/hypothesis-testing";
import { decide, DECISION_CASES, pValueSteps } from "../utils/p-value";

const ALPHAS = [0.1, 0.05, 0.01] as const;
const DIRECTIONS: TestDirection[] = ["left", "right", "two"];

interface Preset {
  label: string;
  mu0: number;
  xbar: number;
  sd: number;
  n: number;
  direction: TestDirection;
}

const PRESETS: Preset[] = [
  { label: "教材案例：x̄ = 100.4，n = 100", mu0: 100, xbar: 100.4, sd: 2, n: 100, direction: "right" },
  { label: "差异 0.3 mm，n = 100", mu0: 100, xbar: 100.3, sd: 2, n: 100, direction: "right" },
  { label: "差异 0.3 mm，n = 400", mu0: 100, xbar: 100.3, sd: 2, n: 400, direction: "right" },
  { label: "大样本小差异：0.05 mm，n = 40000", mu0: 100, xbar: 100.05, sd: 2, n: 40000, direction: "two" },
];

function fmtP(p: number) {
  if (!Number.isFinite(p)) return "—";
  return p < 1e-4 ? p.toExponential(3) : fmt(p, 5);
}

/** 第 80 课：P 值可视化实验室 */
export function PValueLab() {
  const [mu0, setMu0] = useState(100);
  const [xbar, setXbar] = useState(100.4);
  const [sd, setSd] = useState(2);
  const [n, setN] = useState(100);
  const [alpha, setAlpha] = useState<number>(0.05);
  const [direction, setDirection] = useState<TestDirection>("right");
  const [sigmaKnown, setSigmaKnown] = useState(true);

  const res = runTest({ mu0, xbar, sd, n, alpha, direction, sigmaKnown });
  const steps = res.ok ? pValueSteps(mu0, xbar, sd, n, alpha, direction, res.df).steps : [];
  const statName = sigmaKnown ? "z" : "t";
  const diffSpan = Math.max(0.5, 4 * (sd / Math.sqrt(Math.max(1, n))));

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          <span className="self-center text-xs font-medium text-[#64748B]">预设案例：</span>
          {PRESETS.map((p) => (
            <Chip
              key={p.label}
              active={mu0 === p.mu0 && xbar === p.xbar && sd === p.sd && n === p.n && direction === p.direction}
              onClick={() => {
                setMu0(p.mu0);
                setXbar(p.xbar);
                setSd(p.sd);
                setN(p.n);
                setDirection(p.direction);
              }}
            >
              {p.label}
            </Chip>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <NumberField label="原假设均值 μ₀" unit="mm" value={mu0} min={-1e6} max={1e6} step={0.1} onChange={setMu0} />
          <NumberField label={sigmaKnown ? "总体标准差 σ" : "样本标准差 s"} unit="mm" value={sd} min={0.001} max={1000} step={0.1} onChange={setSd} />
          <NumberField label="样本数量 n" unit="1 ～ 100000" value={n} min={1} max={100000} integer onChange={setN} />
          <NumberField label="样本均值 x̄" unit="mm" value={xbar} min={-1e6} max={1e6} step={0.01} onChange={setXbar} />
        </div>
        <label className="block text-sm text-[#334155]">
          拖动样本均值：<span className="font-semibold tabular-nums text-[#2563EB]">x̄ = {fmt(xbar, 3)} mm</span>
          <input
            type="range"
            min={mu0 - diffSpan}
            max={mu0 + diffSpan}
            step={diffSpan / 400}
            value={Math.min(mu0 + diffSpan, Math.max(mu0 - diffSpan, xbar))}
            onChange={(e) => setXbar(Math.round(Number(e.target.value) * 10000) / 10000)}
            className="mt-2 w-full accent-[#2563EB]"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">显著性水平</span>
          {ALPHAS.map((a) => (
            <Chip key={a} active={alpha === a} onClick={() => setAlpha(a)}>
              α = {a.toFixed(2)}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">检验方向</span>
          {DIRECTIONS.map((d) => (
            <Chip key={d} active={direction === d} onClick={() => setDirection(d)}>
              {DIRECTION_LABEL[d]}
            </Chip>
          ))}
          <span className="ml-2 text-xs font-medium text-[#64748B]">统计量：</span>
          <Chip active={sigmaKnown} onClick={() => setSigmaKnown(true)}>
            σ 已知（z）
          </Chip>
          <Chip active={!sigmaKnown} onClick={() => setSigmaKnown(false)}>
            σ 未知（t）
          </Chip>
        </div>
      </div>

      {res.ok ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label={`${statName} 值`} value={fmt(res.stat, 4)} tone="blue" hint={res.df !== null ? `自由度 ${res.df}` : "参照标准正态"} />
            <StatCard label="P 值" value={fmtP(res.p)} tone="blue" />
            <StatCard label="显著性水平 α" value={alpha.toFixed(2)} />
            <StatCard
              label="临界值"
              value={
                direction === "two"
                  ? `±${fmt(res.critical.upper ?? Number.NaN, 4)}`
                  : fmt((direction === "right" ? res.critical.upper : res.critical.lower) ?? Number.NaN, 4)
              }
              tone="red"
            />
            <StatCard label="统计决策" value={res.reject ? "拒绝 H₀" : "不拒绝 H₀"} tone={res.reject ? "red" : "green"} hint={res.reject ? "P ≤ α，统计量在拒绝域内" : "P > α，统计量不在拒绝域内"} />
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <div className="mb-1 flex flex-wrap items-center gap-3 text-sm text-[#0F172A]">
              <InlineMath math={`H_0:\\mu=${fmt(mu0, 2)}`} />
              <InlineMath math={`H_1:\\mu${alternativeSymbol(direction)}${fmt(mu0, 2)}`} />
              <span className="text-xs text-[#64748B]">{DIRECTION_LABEL[direction]}</span>
            </div>
            <DistributionCurve
              df={res.df}
              stat={res.stat}
              critical={res.critical}
              pDirection={direction}
              ariaLabel="P 值可视化：参考分布、检验统计量、P 值尾部与拒绝域"
              statLabel={`${statName} = ${fmt(res.stat, 3)}`}
            />
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
              <span>
                <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-[#2563EB]/35 align-middle" />
                P 值（尾部阴影面积 = {fmtP(res.p)}）
              </span>
              <span>
                <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-[#FCA5A5] align-middle" />
                拒绝域（面积 = α = {alpha}）
              </span>
              <span className="text-[#DC2626]">红色虚线：临界值</span>
              <span className="text-[#0F172A]">黑线：检验统计量</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <p className="mb-2 text-sm font-semibold text-[#0F172A]">逐步计算（实时）</p>
            <ol className="space-y-1">
              {steps.map((st, i) => (
                <li key={st.title} className="flex flex-wrap items-center gap-2 rounded-lg bg-[#F8FAFC] px-3 py-1">
                  <span className="text-xs font-semibold text-[#2563EB]">
                    {i + 1}. {st.title}
                  </span>
                  <div className="min-w-0 flex-1 overflow-x-auto text-sm">
                    <BlockMath math={st.tex} />
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-sm leading-7 text-[#334155]">
              含义：假如原假设成立（μ = {fmt(mu0, 2)}），得到当前或更极端的 {statName} 值的概率是 {fmtP(res.p)}。
              {res.reject ? "这个概率不超过 α，拒绝原假设。" : "这个概率大于 α，证据不足，不拒绝原假设。"}
              它不是“原假设为真的概率”。
            </p>
            <p className="mt-1 text-sm leading-7 text-[#334155]">
              实际差异：x̄ − μ₀ = {fmt(res.diff, 4)} mm。{res.reject && Math.abs(res.diff) < 0.1 ? "虽然统计显著，但差异很小，是否有生产意义需要结合工艺要求判断。" : "统计显著与否之外，还要看这个差异在生产上是否重要。"}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <p className="mb-2 text-sm font-semibold text-[#0F172A]">当前 P 值在不同 α 下的决策</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {ALPHAS.map((a) => {
                const r = decide(res.p, a);
                return (
                  <div key={a} className={`rounded-lg border px-3 py-2 text-sm ${r ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]" : "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]"}`}>
                    α = {a.toFixed(2)}：P {r ? "≤" : ">"} α → {r ? "拒绝 H₀" : "不拒绝 H₀"}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <Notice tone="red">{res.message}</Notice>
      )}

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <p className="mb-2 text-sm font-semibold text-[#0F172A]">P 值与显著性水平对比实验（决策由程序按 P ≤ α 规则计算）</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm tabular-nums">
            <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
              <tr>
                <th className="px-3 py-2 text-right">P 值</th>
                <th className="px-3 py-2 text-right">显著性水平</th>
                <th className="px-3 py-2">比较</th>
                <th className="px-3 py-2">统计决策</th>
              </tr>
            </thead>
            <tbody>
              {DECISION_CASES.map((c) => (
                <tr key={`${c.p}-${c.alpha}`} className="border-t border-[#F1F5F9]">
                  <td className="px-3 py-2 text-right">{c.p.toFixed(3)}</td>
                  <td className="px-3 py-2 text-right">{c.alpha.toFixed(2)}</td>
                  <td className="px-3 py-2">
                    {c.p.toFixed(3)} {c.reject ? "≤" : ">"} {c.alpha.toFixed(2)}
                  </td>
                  <td className={`px-3 py-2 font-semibold ${c.reject ? "text-[#DC2626]" : "text-[#16A34A]"}`}>{c.reject ? "拒绝原假设" : "不拒绝原假设"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs leading-6 text-[#64748B]">
          P 值越小，说明在原假设成立的前提下，观察到当前或更加极端结果越不容易出现。但统计显著不等于实际生产意义重大。
        </p>
      </div>

      <Notice tone="orange">
        P 值不是原假设为真的概率，也不是结果由偶然造成的概率。α 必须在看数据之前设定，不能先算出 P 值再挑一个“刚好显著”的 α。
      </Notice>
    </div>
  );
}
