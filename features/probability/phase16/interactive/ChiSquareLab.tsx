"use client";

import { useCallback, useMemo, useState } from "react";
import { Minus, Play, Plus, Shuffle, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { DensityTailCurve } from "../components/DensityTailCurve";
import { AlphaPicker, KindBadge, Panel, StartHint, Verdict } from "../components/LabParts";
import {
  chiSquareIndependence,
  fisherExact2x2,
  monteCarloChiSquare,
  simulateTable,
  type ChiSquareResult,
  type MonteCarloResult,
} from "../utils/chi-square";
import { chiSquarePdf, fmtP } from "../utils/statistical-distributions";

const AXIS_TICK = { fontSize: 10, fill: "#64748B" };
const DEFAULT_ROWS = ["划痕", "尺寸不合格", "颜色异常"];
const DEFAULT_COLS = ["A 生产线", "B 生产线"];
const DEFAULT_CELLS = [
  ["30", "15"],
  ["20", "35"],
  ["10", "20"],
];
const EXTRA_ROWS = ["变形", "毛刺", "裂纹", "气泡", "污渍"];
const EXTRA_COLS = ["C 生产线", "D 生产线", "E 生产线"];

function toNumber(text: string): number {
  return text.trim() === "" ? Number.NaN : Number(text);
}

interface Snapshot {
  rows: string[];
  cols: string[];
  table: number[][];
  alpha: number;
}

/** 第 84 课：产品缺陷关联分析器 */
export function ChiSquareLab() {
  const [rows, setRows] = useState<string[]>(DEFAULT_ROWS);
  const [cols, setCols] = useState<string[]>(DEFAULT_COLS);
  const [cells, setCells] = useState<string[][]>(DEFAULT_CELLS);
  const [alpha, setAlpha] = useState(0.05);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [mc, setMc] = useState<{ key: string; result: MonteCarloResult } | null>(null);

  const table = cells.map((r) => r.map(toNumber));
  const current: Snapshot = { rows, cols, table, alpha };
  const dirty = snap !== null && JSON.stringify(snap) !== JSON.stringify(current);
  const res = useMemo(() => (snap ? chiSquareIndependence(snap.table, snap.alpha) : null), [snap]);
  const snapKey = JSON.stringify(snap);

  const setCell = (i: number, j: number, v: string) => setCells((prev) => prev.map((r, a) => (a === i ? r.map((c, b) => (b === j ? v : c)) : r)));

  const addRow = () => {
    if (rows.length >= 8) return;
    setRows((p) => [...p, EXTRA_ROWS[(p.length - 3 + EXTRA_ROWS.length) % EXTRA_ROWS.length] ?? `类型 ${p.length + 1}`]);
    setCells((p) => [...p, cols.map(() => "5")]);
  };
  const removeRow = (i: number) => {
    if (rows.length <= 2) return;
    setRows((p) => p.filter((_, a) => a !== i));
    setCells((p) => p.filter((_, a) => a !== i));
  };
  const addCol = () => {
    if (cols.length >= 5) return;
    setCols((p) => [...p, EXTRA_COLS[p.length - 2] ?? `生产线 ${p.length + 1}`]);
    setCells((p) => p.map((r) => [...r, "10"]));
  };
  const removeCol = (j: number) => {
    if (cols.length <= 2) return;
    setCols((p) => p.filter((_, b) => b !== j));
    setCells((p) => p.map((r) => r.filter((_, b) => b !== j)));
  };

  const simulate = (mode: "independent" | "associated" | "small") => {
    const rng = createRng(randomSeed());
    const r = rows.length;
    const totals = cols.map(() => (mode === "small" ? 6 + Math.floor(rng() * 6) : 50 + Math.floor(rng() * 40)));
    const base = rows.map(() => 0.5 + rng());
    const probs = rows.map((_, i) => cols.map(() => (mode === "associated" ? 0.3 + 1.7 * rng() : base[i])));
    const sim = simulateTable(probs.slice(0, r), totals, rng);
    setCells(sim.map((row) => row.map(String)));
  };

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <Panel title="动态列联表（观察频数 O，可直接修改数字和名称）">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-separate border-spacing-1 text-sm">
            <thead>
              <tr>
                <th className="px-2 py-1 text-left text-xs text-[#64748B]">缺陷类型 \ 生产线</th>
                {cols.map((c, j) => (
                  <th key={j} className="px-1 py-1">
                    <div className="flex items-center gap-1">
                      <input
                        value={c}
                        onChange={(e) => setCols((p) => p.map((x, b) => (b === j ? e.target.value : x)))}
                        className="w-full min-w-[72px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs font-semibold text-[#0F172A]"
                        aria-label={`第 ${j + 1} 列名称`}
                      />
                      {cols.length > 2 ? (
                        <button type="button" onClick={() => removeCol(j)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label={`删除 ${c}`}>
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </th>
                ))}
                <th className="px-2 py-1 text-right text-xs text-[#64748B]">行总数</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((rname, i) => {
                const rowTotal = table[i].reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
                return (
                  <tr key={i}>
                    <td className="px-1 py-1">
                      <div className="flex items-center gap-1">
                        {rows.length > 2 ? (
                          <button type="button" onClick={() => removeRow(i)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label={`删除 ${rname}`}>
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                        <input
                          value={rname}
                          onChange={(e) => setRows((p) => p.map((x, a) => (a === i ? e.target.value : x)))}
                          className="w-full min-w-[80px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs font-semibold text-[#0F172A]"
                          aria-label={`第 ${i + 1} 行名称`}
                        />
                      </div>
                    </td>
                    {cells[i].map((v, j) => {
                      const n = toNumber(v);
                      const bad = !Number.isFinite(n) || n < 0 || !Number.isInteger(n);
                      return (
                        <td key={j} className="px-1 py-1">
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            step={1}
                            value={v}
                            onChange={(e) => setCell(i, j, e.target.value)}
                            className={`w-full rounded-md border px-2 py-1 text-right tabular-nums outline-none focus:border-[#2563EB] ${bad ? "border-[#F87171] bg-[#FEF2F2]" : "border-[#CBD5E1] bg-white"}`}
                            aria-label={`${rname} × ${cols[j]}`}
                          />
                        </td>
                      );
                    })}
                    <td className="px-2 py-1 text-right tabular-nums text-[#475569]">{rowTotal}</td>
                  </tr>
                );
              })}
              <tr>
                <td className="px-2 py-1 text-xs text-[#64748B]">列总数</td>
                {cols.map((_, j) => (
                  <td key={j} className="px-2 py-1 text-right tabular-nums text-[#475569]">
                    {table.reduce((s, r) => s + (Number.isFinite(r[j]) ? r[j] : 0), 0)}
                  </td>
                ))}
                <td className="px-2 py-1 text-right font-semibold tabular-nums text-[#0F172A]">
                  {table.flat().reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <ActionButton onClick={addRow} disabled={rows.length >= 8}>
            <Plus className="h-4 w-4" />
            添加缺陷类型
          </ActionButton>
          <ActionButton onClick={addCol} disabled={cols.length >= 5}>
            <Plus className="h-4 w-4" />
            增加生产线
          </ActionButton>
          <ActionButton onClick={() => removeCol(cols.length - 1)} disabled={cols.length <= 2}>
            <Minus className="h-4 w-4" />
            减少生产线
          </ActionButton>
        </div>
      </Panel>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B]">自动生成模拟数据：</span>
          <ActionButton onClick={() => simulate("independent")}>
            <Shuffle className="h-4 w-4" />
            各线缺陷分布相同（H₀ 为真）
          </ActionButton>
          <ActionButton onClick={() => simulate("associated")}>
            <Shuffle className="h-4 w-4" />
            各线缺陷分布不同
          </ActionButton>
          <ActionButton onClick={() => simulate("small")}>
            <Shuffle className="h-4 w-4" />
            小样本（期望频数偏小）
          </ActionButton>
        </div>
        <AlphaPicker alpha={alpha} onChange={setAlpha} />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton variant="primary" onClick={() => setSnap(current)}>
            <Play className="h-4 w-4" />
            执行检验
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRows(DEFAULT_ROWS);
              setCols(DEFAULT_COLS);
              setCells(DEFAULT_CELLS);
              setSnap(null);
            }}
          >
            恢复教材数据
          </ActionButton>
          {dirty ? <span className="text-xs font-medium text-[#B45309]">表格已修改，点击“执行检验”重新计算</span> : null}
        </div>
      </div>

      {!res || !snap ? (
        <StartHint>填好列联表后，点击“执行检验”。</StartHint>
      ) : !res.ok ? (
        <Notice tone="red">{res.message}</Notice>
      ) : (
        <ChiOutput
          res={res}
          snap={snap}
          mc={mc && mc.key === snapKey ? mc.result : null}
          runMc={() => setMc({ key: snapKey, result: monteCarloChiSquare(res, Math.max(500, Math.min(10000, Math.floor(5e6 / res.N))), createRng(randomSeed())) })}
        />
      )}
    </div>
  );
}

function ChiOutput({ res, snap, mc, runMc }: { res: ChiSquareResult; snap: Snapshot; mc: MonteCarloResult | null; runMc: () => void }) {
  const xMax = Math.max(res.critical * 1.6, Math.min(res.chi2 + 2, res.critical * 4), 6);
  const pdf = useCallback((x: number) => chiSquarePdf(x, res.df), [res.df]);
  const is2x2 = res.rows === 2 && res.cols === 2;
  const fisherP = is2x2 ? fisherExact2x2(res.observed) : null;
  const compare = res.observed.flatMap((row, i) => row.map((o, j) => ({ label: `${snap.rows[i]}·${snap.cols[j]}`, O: o, E: res.expected[i][j] })));

  const smallRows = res.rowTotals
    .map((t, i) => ({ t, name: snap.rows[i] }))
    .sort((a, b) => a.t - b.t)
    .slice(0, 2)
    .map((x) => x.name);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="总样本数量 N" value={res.N} />
        <StatCard label="卡方统计量 χ²" value={fmt(res.chi2, 4)} tone="blue" />
        <StatCard label="自由度 df" value={res.df} hint={`(${res.rows} − 1) × (${res.cols} − 1)`} />
        <StatCard label="卡方近似 P 值" value={fmtP(res.p)} tone={res.conditionOk ? "blue" : "orange"} hint={res.conditionOk ? <KindBadge kind="theory" /> : "条件不满足，仅供参考"} />
        <StatCard label={`临界值 χ²(${snap.alpha})`} value={fmt(res.critical, 4)} tone="red" />
        <StatCard label="最小期望频数" value={fmt(res.minExpected, 2)} tone={res.minExpected >= 5 ? "green" : "orange"} />
        <StatCard label="期望频数 < 5 的格子" value={`${res.smallCells} 个（${fmt(res.smallShare * 100, 0)}%）`} tone={res.conditionOk ? "green" : "orange"} />
        <StatCard label="Cramér's V（关联强度）" value={fmt(res.cramersV, 3)} hint="0 = 无关联，1 = 完全关联" />
      </div>

      <Notice tone={res.conditionOk ? "green" : "red"}>
        <span className="font-semibold">期望频数条件检查：</span>
        {res.conditionMessage}
      </Notice>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="实际频数 O 热力图">
          <Heatmap values={res.observed} rows={snap.rows} cols={snap.cols} color="37,99,235" />
        </Panel>
        <Panel title="期望频数 E 热力图（若 H₀ 成立）">
          <Heatmap values={res.expected} rows={snap.rows} cols={snap.cols} color="249,115,22" digits={2} />
        </Panel>
      </div>

      <Panel title="期望频数计算与每格卡方贡献 (O − E)² / E">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs tabular-nums">
            <thead className="bg-[#F8FAFC] text-[#64748B]">
              <tr>
                <th className="px-2 py-2">单元格</th>
                <th className="px-2 py-2">O</th>
                <th className="px-2 py-2">E = 行总数 × 列总数 / N</th>
                <th className="px-2 py-2">O − E</th>
                <th className="px-2 py-2">(O − E)² / E</th>
                <th className="px-2 py-2">调整残差</th>
              </tr>
            </thead>
            <tbody>
              {res.observed.map((row, i) =>
                row.map((o, j) => {
                  const e = res.expected[i][j];
                  const adj = res.adjustedResiduals[i][j];
                  return (
                    <tr key={`${i}-${j}`} className="border-t border-[#F1F5F9]">
                      <td className="px-2 py-1.5">
                        {snap.rows[i]} · {snap.cols[j]}
                      </td>
                      <td className="px-2 py-1.5">{o}</td>
                      <td className={`px-2 py-1.5 ${e < 5 ? "font-semibold text-[#DC2626]" : ""}`}>
                        {res.rowTotals[i]} × {res.colTotals[j]} / {res.N} = {fmt(e, 3)}
                      </td>
                      <td className="px-2 py-1.5">{fmt(o - e, 3)}</td>
                      <td className="px-2 py-1.5 font-semibold">{fmt(res.contributions[i][j], 4)}</td>
                      <td className={`px-2 py-1.5 ${Math.abs(adj) > 1.96 ? "font-semibold text-[#2563EB]" : ""}`}>{fmt(adj, 2)}</td>
                    </tr>
                  );
                }),
              )}
              <tr className="border-t border-[#CBD5E1] bg-[#F8FAFC]">
                <td className="px-2 py-1.5 font-semibold" colSpan={4}>
                  合计 χ²
                </td>
                <td className="px-2 py-1.5 font-bold text-[#1D4ED8]">{fmt(res.chi2, 4)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs leading-6 text-[#64748B]">
          红色 E：期望频数 &lt; 5。调整残差绝对值 &gt; 1.96（蓝色）的格子，是“实际与期望差得最多”的地方，可帮助解释关联来自哪里。
        </p>
      </Panel>

      <Panel title="实际值与期望值对比">
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={compare} margin={{ top: 8, right: 8, left: -18, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={AXIS_TICK} interval={0} angle={compare.length > 6 ? -30 : 0} textAnchor={compare.length > 6 ? "end" : "middle"} height={compare.length > 6 ? 60 : 30} />
              <YAxis tick={AXIS_TICK} />
              <Tooltip formatter={(v) => fmt(Number(v), 2)} />
              <Legend />
              <Bar dataKey="O" name="实际频数 O" fill="#2563EB" isAnimationActive={false} />
              <Bar dataKey="E" name="期望频数 E" fill="#FDBA74" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel title={`卡方分布 χ²(${res.df})：统计量、拒绝域与 P 值`}>
        <DensityTailCurve pdf={pdf} xMax={xMax} stat={res.chi2} critical={res.critical} statLabel={`χ² = ${fmt(res.chi2, 3)}`} ariaLabel="卡方分布与检验统计量" />
      </Panel>

      {res.conditionOk ? (
        <Verdict reject={res.reject}>
          <p className="font-semibold">{res.reject ? "拒绝 H₀：生产线与缺陷类型不独立" : "不拒绝 H₀：没有足够证据说明两者有关联"}</p>
          <p>
            {res.reject
              ? `χ² = ${fmt(res.chi2, 3)}，P = ${fmtP(res.p)} ≤ α = ${snap.alpha}。各生产线的缺陷类型分布存在统计显著差异，生产线与缺陷类型有关联。关联强度 Cramér's V = ${fmt(res.cramersV, 3)}。请结合调整残差看是哪些格子贡献最大。`
              : `χ² = ${fmt(res.chi2, 3)}，P = ${fmtP(res.p)} > α = ${snap.alpha}。观察到的差异可以用随机波动解释；这不等于证明两条线的缺陷分布完全相同。`}
          </p>
          <p className="mt-1 text-xs">“有关联”不等于“生产线导致了某种缺陷”，还可能与原材料批次、班次、检验员等因素有关。</p>
        </Verdict>
      ) : (
        <div className="space-y-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm leading-7 text-[#7F1D1D]">
          <p className="font-semibold">卡方近似不可靠，暂不依据卡方 P 值下结论</p>
          {is2x2 && fisherP !== null ? (
            <div className="rounded-lg border border-[#BBF7D0] bg-white p-3 text-[#14532D]">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                建议：Fisher 精确检验（2×2 表） <KindBadge kind="exact" />
              </p>
              <p>
                固定行、列总数后，用超几何分布精确计算：双侧 P = {fmtP(fisherP)}。{fisherP <= snap.alpha ? `P ≤ α = ${snap.alpha}，拒绝独立性假设。` : `P > α = ${snap.alpha}，没有足够证据说明有关联。`}
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-[#FED7AA] bg-white p-3 text-[#7C2D12]">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                建议一：蒙特卡洛置换检验（不依赖卡方近似） <KindBadge kind="simulation" />
              </p>
              <p>在独立性假设下，保持行、列总数不变随机打乱（最多 10000 次），统计模拟卡方值 ≥ {fmt(res.chi2, 3)} 的比例。</p>
              <div className="mt-2">
                <ActionButton onClick={runMc}>
                  <Shuffle className="h-4 w-4" />
                  {mc ? "重新模拟" : "运行置换模拟"}
                </ActionButton>
              </div>
              {mc ? (
                <p className="mt-2">
                  模拟 P 值 =（{mc.exceed} + 1）/（{mc.reps} + 1）= <span className="font-semibold">{fmt(mc.p, 4)}</span>
                  （随机模拟结果，再运行会略有不同）。{mc.p <= snap.alpha ? `≤ α = ${snap.alpha}，有证据表明存在关联。` : `> α = ${snap.alpha}，没有足够证据说明有关联。`}
                </p>
              ) : null}
            </div>
          )}
          <p>
            {is2x2 ? "另一种做法：" : "建议二："}增加样本量；或在有实际意义的前提下合并类别（例如把总数最少的“{smallRows.join("”“")}”合并为“其他缺陷”），合并后再做卡方检验。不能为了凑出显著结果而随意合并。
          </p>
        </div>
      )}
    </>
  );
}

function Heatmap({ values, rows, cols, color, digits = 0 }: { values: number[][]; rows: string[]; cols: string[]; color: string; digits?: number }) {
  const max = Math.max(...values.flat(), 1e-9);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[280px] border-separate border-spacing-1 text-xs">
        <thead>
          <tr>
            <th />
            {cols.map((c, j) => (
              <th key={j} className="px-2 py-1 font-semibold text-[#475569]">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {values.map((row, i) => (
            <tr key={i}>
              <td className="px-2 py-1 font-semibold text-[#475569]">{rows[i]}</td>
              {row.map((v, j) => {
                const a = 0.08 + 0.85 * (v / max);
                return (
                  <td
                    key={j}
                    className="h-11 rounded-md text-center text-sm font-semibold tabular-nums"
                    style={{ background: `rgba(${color},${a})`, color: a > 0.55 ? "#FFFFFF" : "#0F172A" }}
                  >
                    {fmt(v, digits)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
