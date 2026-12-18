"use client";

import "katex/dist/katex.min.css";
import { useRef, useState } from "react";
import { InlineMath } from "react-katex";
import { FlaskConical, Repeat, Table2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, normal, randomSeed, type Rng } from "../../phase14/utils/random";
import { fmt, fmtPct } from "../../phase14/utils/statistics";
import { DistributionCurve } from "../components/DistributionCurve";
import { NumberField } from "../components/NumberField";
import {
  alternativeSymbol,
  DIRECTION_LABEL,
  simulateTests,
  testFromSample,
  theoreticalRejectionProb,
  type TestDirection,
  type TestMethod,
  type TestResult,
} from "../utils/hypothesis-testing";

const SIZES = [10, 30, 50, 100, 500] as const;
const ALPHAS = [0.01, 0.05, 0.1] as const;
const DIRECTIONS: TestDirection[] = ["left", "right", "two"];
const REPS = [100, 500, 1000] as const;

interface Settings {
  mu0: number;
  muTrue: number;
  sigma: number;
  n: number;
  alpha: number;
  direction: TestDirection;
  method: TestMethod;
}

type SingleResult = TestResult & { xbar: number; s: number; settings: Settings };

interface RepeatResult {
  settings: Settings;
  reps: number;
  rejected: number;
  theory: number;
}

interface SizeRow {
  n: number;
  rate: number;
  theory: number;
}

function sameDirectionAsH1(s: Settings): "h0" | "h1" | "opposite" {
  if (Math.abs(s.muTrue - s.mu0) < 1e-9) return "h0";
  if (s.direction === "two") return "h1";
  if (s.direction === "right") return s.muTrue > s.mu0 ? "h1" : "opposite";
  return s.muTrue < s.mu0 ? "h1" : "opposite";
}

/** 第 79 课：新工艺质量检验器 */
export function HypothesisTestingLab() {
  const [mu0, setMu0] = useState(100);
  const [muTrue, setMuTrue] = useState(100.5);
  const [sigma, setSigma] = useState(2);
  const [n, setN] = useState<number>(100);
  const [alpha, setAlpha] = useState<number>(0.05);
  const [direction, setDirection] = useState<TestDirection>("right");
  const [method, setMethod] = useState<TestMethod>("z");
  const [single, setSingle] = useState<SingleResult | null>(null);
  const [repeat, setRepeat] = useState<RepeatResult | null>(null);
  const [sizeRows, setSizeRows] = useState<{ settings: Settings; rows: SizeRow[] } | null>(null);
  const rngRef = useRef<Rng | null>(null);

  function getRng(): Rng {
    if (!rngRef.current) rngRef.current = createRng(randomSeed());
    return rngRef.current;
  }

  const settings: Settings = { mu0, muTrue, sigma, n, alpha, direction, method };

  function runSingle() {
    const rng = getRng();
    const sample = Array.from({ length: n }, () => normal(muTrue, sigma, rng));
    const res = testFromSample(sample, mu0, method === "z" ? sigma : null, alpha, direction);
    if (res.ok) setSingle({ ...res, settings });
  }

  function runRepeat(reps: number) {
    const sims = simulateTests(muTrue, mu0, sigma, n, alpha, direction, method, reps, getRng());
    setRepeat({
      settings,
      reps,
      rejected: sims.filter((s) => s.reject).length,
      theory: theoreticalRejectionProb(muTrue, mu0, sigma, n, alpha, direction, method),
    });
  }

  function runSizes() {
    const rng = getRng();
    const rows = SIZES.map((size) => {
      const sims = simulateTests(muTrue, mu0, sigma, size, alpha, direction, method, 500, rng);
      return {
        n: size,
        rate: sims.filter((s) => s.reject).length / sims.length,
        theory: theoreticalRejectionProb(muTrue, mu0, sigma, size, alpha, direction, method),
      };
    });
    setSizeRows({ settings, rows });
  }

  const s = single?.settings;
  const kind = repeat ? sameDirectionAsH1(repeat.settings) : null;

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Notice>
        “新工艺真实平均长度”只在模拟中由你设定，用来产生随机样本；检验过程本身看不到它，只能用样本数据判断。把真实均值设为与原工艺相同，就可以观察第一类错误。
      </Notice>

      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField label="原工艺平均长度 μ₀" unit="mm" value={mu0} min={50} max={150} step={0.1} onChange={setMu0} />
          <NumberField label="新工艺真实平均长度（模拟用）" unit="mm" value={muTrue} min={mu0 - 5} max={mu0 + 5} step={0.05} slider onChange={setMuTrue} />
          <NumberField label="总体标准差 σ" unit="mm" value={sigma} min={0.1} max={20} step={0.1} onChange={setSigma} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">样本数量</span>
          {SIZES.map((size) => (
            <Chip key={size} active={n === size} onClick={() => setN(size)}>
              {size}
            </Chip>
          ))}
        </div>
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
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">检验方法</span>
          <Chip active={method === "z"} onClick={() => setMethod("z")}>
            σ 已知：z 检验
          </Chip>
          <Chip active={method === "t"} onClick={() => setMethod("t")}>
            σ 未知：t 检验
          </Chip>
        </div>
        <div className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]">
          <InlineMath math={`H_0:\\ \\mu=${mu0}`} />
          <span className="mx-3 text-[#94A3B8]">|</span>
          <InlineMath math={`H_1:\\ \\mu${alternativeSymbol(direction)}${mu0}`} />
          <span className="ml-3 text-xs text-[#64748B]">（μ：新工艺产品的总体平均长度；方向应在看数据前确定）</span>
        </div>
        <ActionButton variant="primary" onClick={runSingle}>
          <FlaskConical className="h-4 w-4" />
          开始检验（随机抽取 {n} 件）
        </ActionButton>
      </div>

      {single && s ? (
        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-sm font-semibold text-[#0F172A]">
            单次检验结果（{s.method === "z" ? "z 检验" : `t 检验，自由度 ${single.df}`}，{DIRECTION_LABEL[s.direction]}）
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="原假设" value={<InlineMath math={`H_0:\\mu=${s.mu0}`} />} />
            <StatCard label="备择假设" value={<InlineMath math={`H_1:\\mu${alternativeSymbol(s.direction)}${s.mu0}`} />} />
            <StatCard label="样本均值 x̄" value={`${fmt(single.xbar, 4)} mm`} tone="blue" hint={`样本标准差 s = ${fmt(single.s, 4)}`} />
            <StatCard label={`标准误 ${s.method === "z" ? "σ" : "s"}/√n`} value={fmt(single.se, 5)} />
            <StatCard label={`检验统计量 ${s.method}`} value={fmt(single.stat, 4)} tone="blue" />
            <StatCard label="P 值" value={single.p < 1e-4 ? single.p.toExponential(3) : fmt(single.p, 5)} tone="blue" />
            <StatCard label="显著性水平 α" value={s.alpha.toFixed(2)} />
            <StatCard
              label="统计决策"
              value={single.reject ? "拒绝 H₀" : "不拒绝 H₀"}
              tone={single.reject ? "red" : "green"}
              hint={single.reject ? `P = ${fmt(single.p, 4)} ≤ α` : `P = ${fmt(single.p, 4)} > α`}
            />
          </div>
          <DistributionCurve
            df={single.df}
            stat={single.stat}
            critical={single.critical}
            pDirection={s.direction}
            ariaLabel="检验统计量的参考分布、拒绝域与 P 值"
            statLabel={`${s.method} = ${fmt(single.stat, 3)}`}
          />
          <p className="text-xs text-[#64748B]">
            曲线：{s.method === "z" ? "标准正态分布" : `t 分布（自由度 ${single.df}）`}；红色区域：拒绝域（面积 α = {s.alpha}）；红色虚线：临界值；蓝色阴影：P 值；黑线：本次统计量。
          </p>
          <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm leading-7 text-[#334155]">
            {single.reject
              ? `现实语言：如果新工艺的平均长度确实等于 ${s.mu0} mm，得到这样（或更极端）样本的概率只有 ${fmt(single.p, 4)}，不超过 α = ${s.alpha}。因此在 α = ${s.alpha} 下拒绝原假设，认为有统计证据支持 H₁。这并不等于证明了 H₁ 绝对正确。`
              : `现实语言：在 μ = ${s.mu0} 的前提下，得到这样（或更极端）样本的概率为 ${fmt(single.p, 4)}，大于 α = ${s.alpha}。证据不足，不拒绝原假设。这并不等于证明了新工艺没有效果。`}
            <span className="block text-xs text-[#94A3B8]">（教学模式：本次样本来自真实均值 {s.muTrue} mm 的总体。）</span>
          </p>
        </div>
      ) : null}

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-auto text-sm font-semibold text-[#0F172A]">重复检验：同样设置独立重复，统计拒绝 H₀ 的比例</p>
          {REPS.map((r) => (
            <ActionButton key={r} onClick={() => runRepeat(r)}>
              <Repeat className="h-4 w-4" />
              重复 {r} 次
            </ActionButton>
          ))}
        </div>
        {repeat ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="拒绝 H₀ 的次数" value={repeat.rejected} tone="red" />
              <StatCard label="未拒绝 H₀ 的次数" value={repeat.reps - repeat.rejected} tone="green" />
              <StatCard label="模拟拒绝比例" value={fmtPct(repeat.rejected / repeat.reps, 1)} tone="blue" />
              <StatCard
                label={kind === "h0" ? "理论值：α（第一类错误概率）" : kind === "h1" ? "理论值：功效 1 − β" : "理论拒绝概率"}
                value={fmtPct(repeat.theory, 2)}
                hint={repeat.settings.method === "t" ? "由非中心 t 分布数值积分计算" : "由正态分布公式计算"}
              />
            </div>
            <p className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-sm leading-7 text-[#334155]">
              {kind === "h0"
                ? `真实均值等于 μ₀，原假设成立。这 ${repeat.rejected} 次“拒绝”都是第一类错误（冤枉好人），比例应接近 α = ${repeat.settings.alpha}。`
                : kind === "h1"
                  ? `真实均值 ${repeat.settings.muTrue} 符合备择假设。拒绝是正确判断（比例即检验功效）；${repeat.reps - repeat.rejected} 次“未拒绝”都是第二类错误（放过坏人），比例 β ≈ ${fmtPct(1 - repeat.rejected / repeat.reps, 1)}。`
                  : `真实均值位于备择假设的反方向（例如右侧检验但新工艺反而变短）。此时检验几乎不会拒绝 H₀，这提醒我们：方向必须根据业务问题事先确定。`}
            </p>
          </>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-t border-[#F1F5F9] pt-3">
          <p className="mr-auto text-sm font-semibold text-[#0F172A]">不同样本量下的检验表现（每种 n 各重复 500 次）</p>
          <ActionButton variant="primary" onClick={runSizes}>
            <Table2 className="h-4 w-4" />
            比较 n = 10 / 30 / 50 / 100 / 500
          </ActionButton>
        </div>
        {sizeRows ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm tabular-nums">
              <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                <tr>
                  <th className="px-3 py-2">样本数量 n</th>
                  <th className="px-3 py-2">模拟拒绝比例</th>
                  <th className="px-3 py-2">理论拒绝概率</th>
                  <th className="px-3 py-2">含义</th>
                </tr>
              </thead>
              <tbody>
                {sizeRows.rows.map((row) => {
                  const k = sameDirectionAsH1(sizeRows.settings);
                  return (
                    <tr key={row.n} className="border-t border-[#F1F5F9]">
                      <td className="px-3 py-2 font-semibold text-[#2563EB]">{row.n}</td>
                      <td className="px-3 py-2">{fmtPct(row.rate, 1)}</td>
                      <td className="px-3 py-2">{fmtPct(row.theory, 2)}</td>
                      <td className="px-3 py-2 text-xs text-[#64748B]">
                        {k === "h0" ? "第一类错误率（应≈α，与 n 无关）" : k === "h1" ? `功效；第二类错误 β ≈ ${fmtPct(1 - row.theory, 1)}` : "反方向，几乎不拒绝"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-[#64748B]">
              设置：μ₀ = {sizeRows.settings.mu0}，真实均值 = {sizeRows.settings.muTrue}，σ = {sizeRows.settings.sigma}，α = {sizeRows.settings.alpha}，
              {DIRECTION_LABEL[sizeRows.settings.direction]}，{sizeRows.settings.method === "z" ? "z 检验" : "t 检验"}。
            </p>
          </div>
        ) : null}
      </div>

      <Notice tone="orange">
        拒绝原假设不等于证明备择假设绝对正确；未拒绝原假设也不等于证明原假设正确。第一类错误：H₀ 为真却拒绝（概率 = α）；第二类错误：H₁ 为真却没有拒绝（概率 β，样本越大通常越小）。
      </Notice>
    </div>
  );
}
