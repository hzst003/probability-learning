"use client";

import { useMemo, useState } from "react";
import { Play, Shuffle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { DistributionCurve } from "../../phase15/components/DistributionCurve";
import { NumberField } from "../../phase15/components/NumberField";
import { AlphaPicker, DataTextArea, KindBadge, Panel, StartHint, StepList, Verdict } from "../components/LabParts";
import { exactMeanSample, formatList, parseNumberList, randomNormalSample } from "../utils/data-input";
import { DIRECTION_LABEL, fmtP, type TestDirection } from "../utils/statistical-distributions";
import { summarizeGroup, welchSteps, welchTest, type TwoSampleInput } from "../utils/two-sample-test";

const AXIS_TICK = { fontSize: 10, fill: "#64748B" };
const DIRECTIONS: TestDirection[] = ["two", "left", "right"];
const DIRECTION_TEXT: Record<TestDirection, string> = {
  two: "μ₁ ≠ μ₂",
  left: "μ₁ < μ₂（A 更短）",
  right: "μ₁ > μ₂（A 更长）",
};

const DEFAULT_A = formatList(exactMeanSample(100, 100.2, 1.5, createRng(8201)));
const DEFAULT_B = formatList(exactMeanSample(100, 100.8, 2.0, createRng(8202)));

interface LineGen {
  n: number;
  mu: number;
  sigma: number;
}

interface Snapshot {
  a: number[];
  b: number[];
  alpha: number;
  direction: TestDirection;
}

/** 第 82 课：两条生产线质量比较器 */
export function TwoSampleTestLab() {
  const [textA, setTextA] = useState(DEFAULT_A);
  const [textB, setTextB] = useState(DEFAULT_B);
  const [genA, setGenA] = useState<LineGen>({ n: 100, mu: 100.2, sigma: 1.5 });
  const [genB, setGenB] = useState<LineGen>({ n: 100, mu: 100.8, sigma: 2 });
  const [alpha, setAlpha] = useState(0.05);
  const [direction, setDirection] = useState<TestDirection>("two");
  const [practical, setPractical] = useState(0.5);
  const [snap, setSnap] = useState<Snapshot | null>(null);

  const parsedA = useMemo(() => parseNumberList(textA), [textA]);
  const parsedB = useMemo(() => parseNumberList(textB), [textB]);
  const liveA = summarizeGroup(parsedA.values);
  const liveB = summarizeGroup(parsedB.values);

  const current: Snapshot = { a: parsedA.values, b: parsedB.values, alpha, direction };
  const dirty = snap !== null && JSON.stringify(snap) !== JSON.stringify(current);

  const result = useMemo(() => {
    if (!snap) return null;
    const input: TwoSampleInput = { a: summarizeGroup(snap.a), b: summarizeGroup(snap.b), alpha: snap.alpha, direction: snap.direction };
    return { input, res: welchTest(input) };
  }, [snap]);

  const histData = useMemo(() => {
    if (!snap || snap.a.length === 0 || snap.b.length === 0) return [];
    const all = [...snap.a, ...snap.b];
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    const bins = Math.max(6, Math.min(24, Math.round(Math.sqrt(all.length))));
    const width = hi > lo ? (hi - lo) / bins : 1;
    const out = Array.from({ length: bins }, (_, i) => ({ label: fmt(lo + (i + 0.5) * width, 1), A: 0, B: 0 }));
    const put = (v: number, k: "A" | "B", total: number) => {
      const idx = Math.min(bins - 1, Math.floor((v - lo) / width));
      out[idx][k] += 100 / total;
    };
    snap.a.forEach((v) => put(v, "A", snap.a.length));
    snap.b.forEach((v) => put(v, "B", snap.b.length));
    return out;
  }, [snap]);

  const regenerate = (which: "A" | "B") => {
    const g = which === "A" ? genA : genB;
    const values = randomNormalSample(g.n, g.mu, g.sigma, createRng(randomSeed()));
    if (which === "A") setTextA(formatList(values));
    else setTextB(formatList(values));
  };

  const line = (which: "A" | "B") => {
    const live = which === "A" ? liveA : liveB;
    const g = which === "A" ? genA : genB;
    const setG = which === "A" ? setGenA : setGenB;
    const parsed = which === "A" ? parsedA : parsedB;
    const color = which === "A" ? "#2563EB" : "#F97316";
    return (
      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4" style={{ borderTopColor: color, borderTopWidth: 3 }}>
        <p className="text-sm font-semibold" style={{ color }}>
          生产线 {which}
        </p>
        <div className="grid grid-cols-3 gap-2">
          <NumberField label="样本数量" value={g.n} min={2} max={2000} integer onChange={(v) => setG({ ...g, n: v })} />
          <NumberField label="生成均值" unit="mm" value={g.mu} min={0} max={1000} step={0.1} onChange={(v) => setG({ ...g, mu: v })} />
          <NumberField label="生成标准差" unit="mm" value={g.sigma} min={0} max={100} step={0.1} onChange={(v) => setG({ ...g, sigma: v })} />
        </div>
        <ActionButton onClick={() => regenerate(which)}>
          <Shuffle className="h-4 w-4" />
          自动生成 {g.n} 个随机样本
        </ActionButton>
        <DataTextArea label={`产品长度数据（mm），当前 ${parsed.values.length} 个`} value={which === "A" ? textA : textB} onChange={which === "A" ? setTextA : setTextB} invalid={parsed.invalid} />
        <div className="grid grid-cols-3 gap-2">
          <StatCard label="样本数量" value={live.n} />
          <StatCard label="样本均值" value={fmt(live.mean, 3)} />
          <StatCard label="样本标准差" value={fmt(live.sd, 3)} />
        </div>
      </div>
    );
  };

  const res = result?.res;
  const input = result?.input;

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid gap-4 md:grid-cols-2">
        {line("A")}
        {line("B")}
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <AlphaPicker alpha={alpha} onChange={setAlpha} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-xs font-medium text-[#64748B]">备择假设</span>
          {DIRECTIONS.map((d) => (
            <Chip key={d} active={direction === d} onClick={() => setDirection(d)}>
              {DIRECTION_LABEL[d]}：{DIRECTION_TEXT[d]}
            </Chip>
          ))}
        </div>
        <div className="max-w-xs">
          <NumberField label="生产上有意义的最小差异" unit="mm" value={practical} min={0} max={100} step={0.1} onChange={setPractical} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton variant="primary" onClick={() => setSnap(current)}>
            <Play className="h-4 w-4" />
            开始比较
          </ActionButton>
          <ActionButton
            onClick={() => {
              setTextA(DEFAULT_A);
              setTextB(DEFAULT_B);
              setGenA({ n: 100, mu: 100.2, sigma: 1.5 });
              setGenB({ n: 100, mu: 100.8, sigma: 2 });
              setSnap(null);
            }}
          >
            恢复教材数据
          </ActionButton>
          {dirty ? <span className="text-xs font-medium text-[#B45309]">数据或设置已修改，点击“开始比较”重新计算</span> : null}
        </div>
      </div>

      {!res || !input || !snap ? (
        <StartHint>两组数据准备好后，点击“开始比较”。</StartHint>
      ) : !res.ok ? (
        <Notice tone="red">{res.message}</Notice>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="A 均值 / B 均值" value={`${fmt(input.a.mean, 3)} / ${fmt(input.b.mean, 3)}`} />
            <StatCard label="均值差 x̄₁ − x̄₂" value={`${fmt(res.diff, 3)} mm`} tone="blue" />
            <StatCard label="标准误 SE" value={fmt(res.se, 4)} />
            <StatCard label="Welch t 统计量" value={fmt(res.t, 4)} tone="blue" />
            <StatCard label="Welch 自由度 ν" value={fmt(res.df, 2)} hint="Welch–Satterthwaite 近似，不必是整数" />
            <StatCard label="P 值" value={fmtP(res.p)} tone="blue" hint={<KindBadge kind="theory" />} />
            <StatCard label="95% 均值差置信区间" value={`[${fmt(res.ci[0], 3)}, ${fmt(res.ci[1], 3)}]`} hint={`t 临界值 ${fmt(res.tCrit, 3)}`} />
            <StatCard label="统计决策" value={res.reject ? "拒绝 H₀" : "不拒绝 H₀"} tone={res.reject ? "red" : "green"} hint={`α = ${snap.alpha}`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="两组产品长度分布（各组内百分比）">
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={histData} margin={{ top: 8, right: 8, left: -18, bottom: 4 }} barGap={0}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={AXIS_TICK} interval="preserveStartEnd" />
                    <YAxis tick={AXIS_TICK} unit="%" />
                    <Tooltip formatter={(v) => `${fmt(Number(v), 1)}%`} />
                    <Legend />
                    <Bar dataKey="A" name="生产线 A" fill="#2563EB" fillOpacity={0.6} isAnimationActive={false} />
                    <Bar dataKey="B" name="生产线 B" fill="#F97316" fillOpacity={0.6} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
            <Panel title="两组均值对比（误差线为各自 95% 均值置信区间）">
              <MeansChart a={input.a} b={input.b} />
            </Panel>
          </div>

          <Panel title="均值差 μ₁ − μ₂ 的 95% 置信区间">
            <DiffCiChart diff={res.diff} ci={res.ci} practical={practical} />
            <p className="mt-1 text-xs leading-6 text-[#64748B]">
              绿色带：±{practical} mm 以内，认为生产上差异不重要（可在上方修改）。红色虚线：0（两线均值相同）。
            </p>
          </Panel>

          <Panel title={`t 分布（自由度 ${fmt(res.df, 1)}）：t 统计量、拒绝域与 P 值`}>
            <DistributionCurve
              df={res.df}
              stat={res.t}
              critical={res.critical}
              pDirection={snap.direction}
              statLabel={`t = ${fmt(res.t, 3)}`}
              ariaLabel="Welch t 检验的参考分布"
            />
          </Panel>

          <Panel title="逐步计算（实时）">
            <StepList steps={welchSteps(input, res)} />
          </Panel>

          <Verdict reject={res.reject}>
            <p className="font-semibold">{res.reject ? "存在统计显著差异" : "没有足够证据说明存在差异"}</p>
            <p>
              {res.reject
                ? `在 α = ${snap.alpha} 下，两条生产线的总体平均长度存在统计显著差异：生产线 A 比 B ${res.diff < 0 ? "短" : "长"}约 ${fmt(Math.abs(res.diff), 3)} mm，95% 置信区间为 [${fmt(res.ci[0], 3)}, ${fmt(res.ci[1], 3)}] mm。`
                : `在 α = ${snap.alpha} 下，没有足够证据说明两条生产线的总体平均长度不同（这不等于证明两者完全相同）。95% 置信区间 [${fmt(res.ci[0], 3)}, ${fmt(res.ci[1], 3)}] mm 包含了 0 附近的值。`}
            </p>
            <p className="mt-1">
              实际意义：
              {Math.max(Math.abs(res.ci[0]), Math.abs(res.ci[1])) < practical
                ? `整个置信区间都在 ±${practical} mm 以内，即使存在差异，也很可能小到对生产没有影响。`
                : Math.min(Math.abs(res.ci[0]), Math.abs(res.ci[1])) >= practical && res.ci[0] * res.ci[1] > 0
                  ? `整个置信区间都超出了 ±${practical} mm，差异很可能具有生产意义。`
                  : `置信区间跨越了“有意义差异”的边界 ${practical} mm，差异是否重要还无法确定。`}
              统计显著不代表实际差异一定具有生产意义。
            </p>
          </Verdict>

          {res.pooled ? (
            <Panel title="对照：如果错误地假设两条线方差相等（合并方差 t 检验）">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-sm tabular-nums">
                  <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2">方法</th>
                      <th className="px-3 py-2">标准误</th>
                      <th className="px-3 py-2">t</th>
                      <th className="px-3 py-2">自由度</th>
                      <th className="px-3 py-2">P 值</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-[#F1F5F9]">
                      <td className="px-3 py-2 font-semibold text-[#2563EB]">Welch（默认，推荐）</td>
                      <td className="px-3 py-2">{fmt(res.se, 4)}</td>
                      <td className="px-3 py-2">{fmt(res.t, 4)}</td>
                      <td className="px-3 py-2">{fmt(res.df, 2)}</td>
                      <td className="px-3 py-2">{fmtP(res.p)}</td>
                    </tr>
                    <tr className="border-t border-[#F1F5F9]">
                      <td className="px-3 py-2">合并方差 t（假设 σ₁ = σ₂）</td>
                      <td className="px-3 py-2">{fmt(res.pooled.se, 4)}</td>
                      <td className="px-3 py-2">{fmt(res.pooled.t, 4)}</td>
                      <td className="px-3 py-2">{res.pooled.df}</td>
                      <td className="px-3 py-2">{fmtP(res.pooled.p)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs leading-6 text-[#64748B]">
                方差比（大 / 小）= {Number.isFinite(res.varianceRatio) ? fmt(res.varianceRatio, 2) : "∞"}。两组样本量相近、方差接近时两种方法结果几乎相同；方差和样本量都不同时，合并方差法可能给出误导的 P 值，所以本课默认使用 Welch。
              </p>
            </Panel>
          ) : null}

          {res.warnings.map((w) => (
            <Notice key={w} tone="orange">
              {w}
            </Notice>
          ))}
        </>
      )}
    </div>
  );
}

function MeansChart({ a, b }: { a: { n: number; mean: number; sd: number }; b: { n: number; mean: number; sd: number } }) {
  const W = 400;
  const H = 240;
  const half = (g: typeof a) => {
    const se = g.sd / Math.sqrt(g.n);
    return 1.96 * (Number.isFinite(se) ? se : 0);
  };
  const lo = Math.min(a.mean - half(a), b.mean - half(b));
  const hi = Math.max(a.mean + half(a), b.mean + half(b));
  const pad = (hi - lo) * 0.25 || 0.5;
  const yMin = lo - pad;
  const yMax = hi + pad;
  const sy = (v: number) => 16 + ((yMax - v) / (yMax - yMin)) * (H - 48);
  const groups = [
    { name: "生产线 A", g: a, x: W * 0.3, color: "#2563EB" },
    { name: "生产线 B", g: b, x: W * 0.7, color: "#F97316" },
  ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="两组均值与置信区间">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const v = yMin + t * (yMax - yMin);
        return (
          <g key={t}>
            <line x1={40} x2={W - 10} y1={sy(v)} y2={sy(v)} stroke="#E2E8F0" />
            <text x={36} y={sy(v) + 4} textAnchor="end" fontSize={10} fill="#64748B">
              {fmt(v, 2)}
            </text>
          </g>
        );
      })}
      {groups.map(({ name, g, x, color }) => (
        <g key={name}>
          <line x1={x} x2={x} y1={sy(g.mean - half(g))} y2={sy(g.mean + half(g))} stroke={color} strokeWidth={2} />
          <line x1={x - 10} x2={x + 10} y1={sy(g.mean - half(g))} y2={sy(g.mean - half(g))} stroke={color} strokeWidth={2} />
          <line x1={x - 10} x2={x + 10} y1={sy(g.mean + half(g))} y2={sy(g.mean + half(g))} stroke={color} strokeWidth={2} />
          <circle cx={x} cy={sy(g.mean)} r={6} fill={color} />
          <text x={x + 14} y={sy(g.mean) + 4} fontSize={11} fill="#0F172A">
            {fmt(g.mean, 3)}
          </text>
          <text x={x} y={H - 10} textAnchor="middle" fontSize={12} fill="#334155">
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

function DiffCiChart({ diff, ci, practical }: { diff: number; ci: [number, number]; practical: number }) {
  const W = 640;
  const H = 90;
  const span = Math.max(Math.abs(ci[0]), Math.abs(ci[1]), practical) * 1.3 || 1;
  const sx = (v: number) => 20 + ((v + span) / (2 * span)) * (W - 40);
  const ticks = [-span, -span / 2, 0, span / 2, span];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="均值差置信区间">
      <rect x={sx(-practical)} y={14} width={Math.max(0, sx(practical) - sx(-practical))} height={44} fill="#DCFCE7" />
      <line x1={sx(0)} x2={sx(0)} y1={8} y2={64} stroke="#DC2626" strokeDasharray="5 4" />
      <line x1={sx(ci[0])} x2={sx(ci[1])} y1={36} y2={36} stroke="#1D4ED8" strokeWidth={4} strokeLinecap="round" />
      <circle cx={sx(diff)} cy={36} r={6} fill="#1D4ED8" />
      <text x={sx(ci[0])} y={28} textAnchor="middle" fontSize={11} fill="#1D4ED8">
        {fmt(ci[0], 3)}
      </text>
      <text x={sx(ci[1])} y={28} textAnchor="middle" fontSize={11} fill="#1D4ED8">
        {fmt(ci[1], 3)}
      </text>
      <line x1={20} x2={W - 20} y1={68} y2={68} stroke="#94A3B8" />
      {ticks.map((t) => (
        <text key={t} x={sx(t)} y={84} textAnchor="middle" fontSize={10} fill="#64748B">
          {fmt(t, 2)}
        </text>
      ))}
    </svg>
  );
}
