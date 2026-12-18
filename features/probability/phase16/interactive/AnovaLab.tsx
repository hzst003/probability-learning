"use client";

import { useCallback, useMemo, useState } from "react";
import { CheckCircle2, Minus, Play, Plus, Shuffle, TriangleAlert } from "lucide-react";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { NumberField } from "../../phase15/components/NumberField";
import { DensityTailCurve } from "../components/DensityTailCurve";
import { AlphaPicker, DataTextArea, KindBadge, Panel, StartHint, Verdict } from "../components/LabParts";
import { oneWayAnova, type AnovaGroupInput, type AnovaResult } from "../utils/anova";
import { formatList, parseNumberList, randomNormalSample } from "../utils/data-input";
import { fmtP, fPdf } from "../utils/statistical-distributions";

const COLORS = ["#2563EB", "#F97316", "#16A34A"];
const NAMES = ["A 工艺", "B 工艺", "C 工艺"];
const DEFAULT_TEXT = ["100, 101, 99, 102, 100, 101", "103, 104, 102, 105, 103, 104", "98, 99, 97, 100, 98, 99"];

interface Gen {
  n: number;
  mu: number;
  sigma: number;
}

const DEFAULT_GEN: Gen[] = [
  { n: 6, mu: 100.5, sigma: 1 },
  { n: 6, mu: 103.5, sigma: 1 },
  { n: 6, mu: 98.5, sigma: 1 },
];

/** 第 83 课：三种生产工艺比较器 */
export function AnovaLab() {
  const [texts, setTexts] = useState<string[]>(DEFAULT_TEXT);
  const [gens, setGens] = useState<Gen[]>(DEFAULT_GEN);
  const [alpha, setAlpha] = useState(0.05);
  const [snap, setSnap] = useState<{ groups: AnovaGroupInput[]; alpha: number } | null>(null);

  const parsed = useMemo(() => texts.map((t) => parseNumberList(t)), [texts]);
  const current = { groups: parsed.map((p, i) => ({ name: NAMES[i], values: p.values })), alpha };
  const dirty = snap !== null && JSON.stringify(snap) !== JSON.stringify(current);
  const res = useMemo(() => (snap ? oneWayAnova(snap.groups, snap.alpha) : null), [snap]);

  const setText = (i: number, v: string) => setTexts((prev) => prev.map((t, j) => (j === i ? v : t)));
  const setGen = (i: number, g: Gen) => setGens((prev) => prev.map((x, j) => (j === i ? g : x)));

  const addOne = (i: number) => {
    const g = gens[i];
    const [v] = randomNormalSample(1, g.mu, g.sigma, createRng(randomSeed()), 1);
    const values = [...parsed[i].values, v];
    setText(i, formatList(values, 2));
  };
  const removeOne = (i: number) => setText(i, formatList(parsed[i].values.slice(0, -1), 2));
  const regenerate = useCallback(
    (which: number | "all") => {
      const rng = createRng(randomSeed());
      setTexts((prev) =>
        prev.map((t, i) => (which === "all" || which === i ? formatList(randomNormalSample(gens[i].n, gens[i].mu, gens[i].sigma, rng, 1), 1) : t)),
      );
    },
    [gens],
  );

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="grid gap-4 lg:grid-cols-3">
        {NAMES.map((name, i) => {
          const values = parsed[i].values;
          const m = values.length ? values.reduce((a, b) => a + b, 0) / values.length : Number.NaN;
          return (
            <div key={name} className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4" style={{ borderTopColor: COLORS[i], borderTopWidth: 3 }}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold" style={{ color: COLORS[i] }}>
                  {name}
                </p>
                <span className="text-xs text-[#64748B]">
                  n = {values.length}，均值 {fmt(m, 2)}
                </span>
              </div>
              <DataTextArea label="产品长度（mm）" value={texts[i]} onChange={(v) => setText(i, v)} invalid={parsed[i].invalid} rows={3} />
              <div className="flex flex-wrap gap-2">
                <ActionButton onClick={() => addOne(i)}>
                  <Plus className="h-4 w-4" />
                  添加样本
                </ActionButton>
                <ActionButton onClick={() => removeOne(i)} disabled={values.length === 0}>
                  <Minus className="h-4 w-4" />
                  删除最后一个
                </ActionButton>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#F8FAFC] p-2">
                <NumberField label="样本数" value={gens[i].n} min={2} max={200} integer onChange={(v) => setGen(i, { ...gens[i], n: v })} />
                <NumberField label="均值" value={gens[i].mu} min={0} max={1000} step={0.5} onChange={(v) => setGen(i, { ...gens[i], mu: v })} />
                <NumberField label="波动 σ" value={gens[i].sigma} min={0} max={50} step={0.1} onChange={(v) => setGen(i, { ...gens[i], sigma: v })} />
              </div>
              <ActionButton onClick={() => regenerate(i)}>
                <Shuffle className="h-4 w-4" />
                按上述参数生成本组
              </ActionButton>
            </div>
          );
        })}
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <AlphaPicker alpha={alpha} onChange={setAlpha} />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton variant="primary" onClick={() => setSnap(current)}>
            <Play className="h-4 w-4" />
            开始方差分析
          </ActionButton>
          <ActionButton onClick={() => regenerate("all")}>
            <Shuffle className="h-4 w-4" />
            三组都随机生成
          </ActionButton>
          <ActionButton
            onClick={() => {
              setTexts(DEFAULT_TEXT);
              setGens(DEFAULT_GEN);
              setSnap(null);
            }}
          >
            恢复教材数据
          </ActionButton>
          {dirty ? <span className="text-xs font-medium text-[#B45309]">数据已修改，点击“开始方差分析”重新计算</span> : null}
        </div>
        <p className="text-xs leading-6 text-[#64748B]">
          小实验：把三组“均值”调成相同、再生成，看 F 是否接近 1；把“波动 σ”调大，看组内均方如何淹没组间差异。
        </p>
      </div>

      {!res || !snap ? (
        <StartHint>三组数据准备好后，点击“开始方差分析”。</StartHint>
      ) : !res.ok ? (
        <Notice tone="red">{res.message}</Notice>
      ) : (
        <AnovaOutput res={res} groups={snap.groups} alpha={snap.alpha} />
      )}
    </div>
  );
}

function AnovaOutput({ res, groups, alpha }: { res: AnovaResult; groups: AnovaGroupInput[]; alpha: number }) {
  const xMax = Math.max(6, Math.min(40, Math.max(res.fCrit * 1.6, res.F + 1)));
  const pdf = useCallback((x: number) => fPdf(x, res.dfB, res.dfW), [res.dfB, res.dfW]);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {res.groups.map((g) => (
          <StatCard key={g.name} label={`${g.name}：n = ${g.n}`} value={`x̄ = ${fmt(g.mean, 3)}`} hint={`标准差 s = ${fmt(g.sd, 3)}`} />
        ))}
        <StatCard label="总体均值 x̿（全部数据）" value={fmt(res.grandMean, 4)} hint={`总样本数 N = ${res.N}`} />
      </div>

      <Panel title="方差分析表">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm tabular-nums">
            <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
              <tr>
                <th className="px-3 py-2">差异来源</th>
                <th className="px-3 py-2">平方和 SS</th>
                <th className="px-3 py-2">自由度 df</th>
                <th className="px-3 py-2">均方 MS</th>
                <th className="px-3 py-2">F</th>
                <th className="px-3 py-2">P 值</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-[#F1F5F9]">
                <td className="px-3 py-2 font-semibold text-[#2563EB]">组间（工艺不同）</td>
                <td className="px-3 py-2">SSB = {fmt(res.ssb, 4)}</td>
                <td className="px-3 py-2">k − 1 = {res.dfB}</td>
                <td className="px-3 py-2">MSB = {fmt(res.msb, 4)}</td>
                <td className="px-3 py-2 font-semibold">{fmt(res.F, 4)}</td>
                <td className="px-3 py-2 font-semibold">{fmtP(res.p)}</td>
              </tr>
              <tr className="border-t border-[#F1F5F9]">
                <td className="px-3 py-2 font-semibold text-[#F97316]">组内（随机波动）</td>
                <td className="px-3 py-2">SSW = {fmt(res.ssw, 4)}</td>
                <td className="px-3 py-2">N − k = {res.dfW}</td>
                <td className="px-3 py-2">MSW = {fmt(res.msw, 4)}</td>
                <td className="px-3 py-2" />
                <td className="px-3 py-2" />
              </tr>
              <tr className="border-t border-[#F1F5F9] text-[#64748B]">
                <td className="px-3 py-2">总计</td>
                <td className="px-3 py-2">SST = {fmt(res.sst, 4)}</td>
                <td className="px-3 py-2">N − 1 = {res.N - 1}</td>
                <td className="px-3 py-2" />
                <td className="px-3 py-2" />
                <td className="px-3 py-2" />
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs leading-6 text-[#64748B]">
          F = MSB / MSW = {fmt(res.msb, 4)} / {fmt(res.msw, 4)} = {fmt(res.F, 4)}；临界值 F<sub>{alpha}</sub>({res.dfB}, {res.dfW}) = {fmt(res.fCrit, 4)}；
          η² = SSB / SST = {fmt(res.etaSquared, 3)}（组间差异占总差异的 {fmt(res.etaSquared * 100, 1)}%）。
        </p>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="三组数据散点图、组均值与总体均值参考线">
          <GroupScatter res={res} groups={groups} />
        </Panel>
        <Panel title="组间与组内差异的可视化">
          <SsBars res={res} />
        </Panel>
      </div>

      <Panel title={`F 分布 F(${res.dfB}, ${res.dfW})：F 统计量、拒绝域与 P 值`}>
        <DensityTailCurve pdf={pdf} xMax={xMax} stat={res.F} critical={res.fCrit} statLabel={`F = ${fmt(res.F, 3)}`} ariaLabel="F 分布与检验统计量" />
        <p className="mt-1 text-xs text-[#64748B]">
          蓝色阴影：P 值 = P(F ≥ {fmt(res.F, 3)}) = {fmtP(res.p)}；红色：拒绝域（面积 α = {alpha}）。F 检验永远看右尾：组间差异相对组内波动越大，F 越大。
        </p>
      </Panel>

      <Verdict reject={res.reject}>
        <p className="font-semibold">{res.reject ? "拒绝原假设：至少有一种工艺的总体均值不同" : "不拒绝原假设：没有足够证据说明三种工艺的均值不同"}</p>
        <p>
          {res.reject
            ? `P = ${fmtP(res.p)} ≤ α = ${alpha}。数据提供了“至少一组总体均值不同”的证据。但 ANOVA 只回答“是否有差异”，不回答“哪两组不同”，需要看下方的事后比较。`
            : `P = ${fmtP(res.p)} > α = ${alpha}。组间差异与组内随机波动相比不够大；这不等于证明三种工艺完全相同。`}
        </p>
      </Verdict>

      <Panel title="ANOVA 基本条件检查">
        <ul className="space-y-2">
          {res.checks.map((c) => (
            <li key={c.label} className="flex gap-2 text-sm leading-6">
              {c.ok ? <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#16A34A]" /> : <TriangleAlert className="mt-1 h-4 w-4 shrink-0 text-[#D97706]" />}
              <span>
                <span className="font-semibold text-[#0F172A]">{c.label}：</span>
                <span className="text-[#475569]">{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel
        title={
          <span className="flex flex-wrap items-center gap-2">
            事后比较：Tukey HSD（控制整体第一类错误率 = α） <KindBadge kind="theory" />
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm tabular-nums">
            <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
              <tr>
                <th className="px-3 py-2">比较</th>
                <th className="px-3 py-2">均值差</th>
                <th className="px-3 py-2">HSD 临界差</th>
                <th className="px-3 py-2">q 统计量</th>
                <th className="px-3 py-2">调整后 P 值</th>
                <th className="px-3 py-2">结论</th>
              </tr>
            </thead>
            <tbody>
              {res.tukey.map((t) => (
                <tr key={`${t.a}-${t.b}`} className="border-t border-[#F1F5F9]">
                  <td className="px-3 py-2">
                    {t.a} − {t.b}
                  </td>
                  <td className="px-3 py-2">{fmt(t.diff, 3)}</td>
                  <td className="px-3 py-2">±{fmt(t.hsd, 3)}</td>
                  <td className="px-3 py-2">{fmt(t.q, 3)}</td>
                  <td className="px-3 py-2">{fmtP(t.p)}</td>
                  <td className={`px-3 py-2 font-semibold ${t.significant ? "text-[#DC2626]" : "text-[#16A34A]"}`}>{t.significant ? "差异显著" : "无显著差异"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs leading-6 text-[#64748B]">
          学生化极差临界值 q<sub>{alpha}</sub>({res.k}, {res.dfW}) = {fmt(res.qCrit, 3)}；|均值差| &gt; HSD 临界差即判为显著。
          {res.reject ? "" : " 注意：ANOVA 没有拒绝 H₀ 时，一般不必再做事后比较。"}
        </p>
      </Panel>
    </>
  );
}

function GroupScatter({ res, groups }: { res: AnovaResult; groups: AnovaGroupInput[] }) {
  const W = 420;
  const H = 280;
  const all = groups.flatMap((g) => g.values);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo) * 0.12 || 1;
  const yMin = lo - pad;
  const yMax = hi + pad;
  const sy = (v: number) => 14 + ((yMax - v) / (yMax - yMin)) * (H - 44);
  const colW = (W - 50) / groups.length;
  const cx = (i: number) => 50 + colW * (i + 0.5);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="三组数据散点图">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const v = yMin + t * (yMax - yMin);
        return (
          <g key={t}>
            <line x1={46} x2={W - 6} y1={sy(v)} y2={sy(v)} stroke="#F1F5F9" />
            <text x={42} y={sy(v) + 4} textAnchor="end" fontSize={10} fill="#64748B">
              {fmt(v, 1)}
            </text>
          </g>
        );
      })}
      <line x1={46} x2={W - 6} y1={sy(res.grandMean)} y2={sy(res.grandMean)} stroke="#0F172A" strokeDasharray="6 4" />
      <text x={W - 8} y={sy(res.grandMean) - 4} textAnchor="end" fontSize={10} fill="#0F172A">
        总体均值 {fmt(res.grandMean, 2)}
      </text>
      {groups.map((g, i) => {
        const m = res.groups[i].mean;
        return (
          <g key={g.name}>
            {g.values.map((v, j) => {
              const jitter = ((j * 37) % 11) / 10 - 0.5;
              const x = cx(i) - 18 + jitter * 22;
              return (
                <g key={j}>
                  <line x1={x} x2={x} y1={sy(v)} y2={sy(m)} stroke={COLORS[i]} strokeOpacity={0.25} />
                  <circle cx={x} cy={sy(v)} r={3.5} fill={COLORS[i]} fillOpacity={0.75} />
                </g>
              );
            })}
            <line x1={cx(i) - 34} x2={cx(i) + 30} y1={sy(m)} y2={sy(m)} stroke={COLORS[i]} strokeWidth={3} />
            <line x1={cx(i) + 22} x2={cx(i) + 22} y1={sy(m)} y2={sy(res.grandMean)} stroke={COLORS[i]} strokeWidth={2} strokeDasharray="3 2" />
            <text x={cx(i)} y={H - 10} textAnchor="middle" fontSize={12} fill="#334155">
              {g.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SsBars({ res }: { res: AnovaResult }) {
  const shareB = res.ssb / res.sst;
  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="mb-1 text-xs text-[#64748B]">总平方和 SST = {fmt(res.sst, 3)} 被分解为两部分：</p>
        <div className="flex h-8 w-full overflow-hidden rounded-lg border border-[#E2E8F0]">
          <div className="flex items-center justify-center bg-[#2563EB] text-xs font-semibold text-white" style={{ width: `${shareB * 100}%` }}>
            {shareB > 0.12 ? `SSB ${fmt(shareB * 100, 1)}%` : ""}
          </div>
          <div className="flex flex-1 items-center justify-center bg-[#FDBA74] text-xs font-semibold text-[#7C2D12]">
            {1 - shareB > 0.12 ? `SSW ${fmt((1 - shareB) * 100, 1)}%` : ""}
          </div>
        </div>
      </div>
      <div>
        <p className="mb-1 text-xs text-[#64748B]">但比较要用“均方”（平方和 ÷ 自由度），F = MSB / MSW：</p>
        {[
          { label: `组间均方 MSB = ${fmt(res.ssb, 2)} / ${res.dfB}`, v: res.msb, color: "#2563EB" },
          { label: `组内均方 MSW = ${fmt(res.ssw, 2)} / ${res.dfW}`, v: res.msw, color: "#F97316" },
        ].map((row) => {
          const max = Math.max(res.msb, res.msw);
          return (
            <div key={row.label} className="mb-2">
              <div className="flex justify-between text-xs text-[#475569]">
                <span>{row.label}</span>
                <span className="font-semibold tabular-nums">{fmt(row.v, 3)}</span>
              </div>
              <div className="mt-1 h-4 rounded bg-[#F1F5F9]">
                <div className="h-4 rounded" style={{ width: `${Math.max(1, (row.v / max) * 100)}%`, background: row.color }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs leading-6 text-[#475569]">
        散点图中：每个点到本组均值线的竖线 = 组内差异（构成 SSW）；组均值到总体均值的虚线 = 组间差异（每组乘以 nᵢ 后构成 SSB）。
      </p>
      <ul className="space-y-1 text-xs text-[#475569]">
        {res.groups.map((g) => (
          <li key={g.name} className="tabular-nums">
            {g.name}：nᵢ(x̄ᵢ − x̿)² = {g.n} × ({fmt(g.mean, 3)} − {fmt(res.grandMean, 3)})² = {fmt(g.ssbPart, 3)}；组内 Σ(x − x̄ᵢ)² = {fmt(g.sswPart, 3)}
          </li>
        ))}
      </ul>
    </div>
  );
}
