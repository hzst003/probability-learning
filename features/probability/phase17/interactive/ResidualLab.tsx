"use client";

import { useMemo, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Shuffle } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, normal, randomSeed, type Rng } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { Panel } from "../../phase16/components/LabParts";
import { fmtP, standardPdf } from "../../phase16/utils/statistical-distributions";
import { MiniPlot } from "../components/MiniPlot";
import { RegressionScatter, type DataPoint } from "../components/RegressionScatter";
import { diagnose, ols, polynomialColumns, polynomialRow, qqCriticalCorrelation, type Diagnostics, type OlsResult } from "../utils/regression";

export const RESIDUAL_TEXTBOOK: [number, number][] = [
  [1, 81],
  [2, 110],
  [3, 125],
  [4, 139],
  [5, 153],
  [6, 171],
  [7, 178],
  [8, 181],
  [9, 185],
  [10, 191],
  [11, 189],
  [12, 185],
];

export type Scenario = "textbook" | "good" | "curve" | "funnel" | "outlier" | "time";

const SCENARIOS: { id: Scenario; label: string; hint: string }[] = [
  { id: "textbook", label: "教材数据", hint: "运行时间越长，产量增长越慢（机器升温、效率下降）" },
  { id: "good", label: "合理模型", hint: "真实关系是直线，误差独立、等方差、近似正态" },
  { id: "curve", label: "非线性", hint: "真实关系是曲线，直线模型系统性地高估或低估" },
  { id: "funnel", label: "异方差（喇叭形）", hint: "产量越大，波动越大" },
  { id: "outlier", label: "异常值 / 强影响点", hint: "某天记录错误或设备故障" },
  { id: "time", label: "误差自相关", hint: "按时间顺序记录，相邻几天的误差相互影响" },
];

export function generate(s: Scenario, rng: Rng): DataPoint[] {
  const pts = (rows: [number, number][]) => rows.map(([x, y], i) => ({ id: i + 1, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }));
  if (s === "textbook") return pts(RESIDUAL_TEXTBOOK);
  if (s === "good") return pts(Array.from({ length: 20 }, (_, i) => [1 + i * 0.6, 50 + 10 * (1 + i * 0.6) + normal(0, 5, rng)]));
  if (s === "curve") return pts(Array.from({ length: 20 }, (_, i) => [1 + i * 0.6, 40 + 2.2 * (1 + i * 0.6) ** 2 + normal(0, 4, rng)]));
  if (s === "funnel") return pts(Array.from({ length: 28 }, (_, i) => [1 + i * 0.5, 50 + 10 * (1 + i * 0.5) + normal(0, 1 + 1.6 * (1 + i * 0.5), rng)]));
  if (s === "outlier") {
    const base: [number, number][] = Array.from({ length: 15 }, (_, i) => [1 + i * 0.6, 50 + 10 * (1 + i * 0.6) + normal(0, 4, rng)]);
    base.push([16, 140]);
    return pts(base);
  }
  let e = 0;
  return pts(
    Array.from({ length: 30 }, (_, i) => {
      e = 0.85 * e + normal(0, 4, rng);
      return [1 + i * 0.5, 50 + 10 * (1 + i * 0.5) + e];
    }),
  );
}

interface Analysis {
  fit: OlsResult;
  diag: Diagnostics;
  /** 残差对 (ŷ − 均值)² 回归的斜率 P 值：小则说明残差有弯曲规律 */
  curvatureP: number;
  predict: (x: number) => number;
  qqCrit: number;
}

function analyze(points: DataPoint[], degree: 1 | 2): Analysis | { error: string } {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  if (points.length < degree + 3) return { error: `至少需要 ${degree + 3} 个数据点才能做残差诊断。` };
  const cols = polynomialColumns(xs, degree);
  const fit = ols(cols, ys, degree === 1 ? ["x"] : ["x", "x²"]);
  if (!fit.ok) return { error: fit.message };
  if (fit.dropped.length > 0) return { error: "x 的取值太少（全部相同或只有两种取值），无法拟合这个模型。" };
  const diag = diagnose(fit, cols);
  const mf = fit.fitted.reduce((a, b) => a + b, 0) / fit.n;
  const aux = ols([fit.fitted.map((f) => (f - mf) ** 2)], fit.residuals, ["c"]);
  const curvatureP = aux.ok && aux.dropped.length === 0 ? aux.coef[1].p : Number.NaN;
  const beta = fit.coef.map((c) => c.estimate ?? 0);
  const predict = (x: number) => polynomialRow(x, xs, degree).reduce((a, v, k) => a + v * beta[k + 1], beta[0]);
  return { fit, diag, curvatureP, predict, qqCrit: qqCriticalCorrelation(fit.n) };
}

/** 残差按拟合值排序后的滑动平均，用来显示残差的整体走势 */
function trendLine(xs: number[], ys: number[]): { x: number; y: number }[] {
  const idx = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]);
  const k = Math.max(2, Math.round(xs.length / 6));
  return idx.map((_, pos) => {
    const lo = Math.max(0, pos - k);
    const hi = Math.min(idx.length - 1, pos + k);
    let s = 0;
    for (let q = lo; q <= hi; q += 1) s += ys[idx[q]];
    return { x: xs[idx[pos]], y: s / (hi - lo + 1) };
  });
}

/** 第 89 课：残差诊断实验室 */
export function ResidualLab() {
  const [scenario, setScenario] = useState<Scenario>("textbook");
  const [points, setPoints] = useState<DataPoint[]>(() => generate("textbook", createRng(8901)));
  const [degree, setDegree] = useState<1 | 2>(1);

  const res = useMemo(() => analyze(points, degree), [points, degree]);
  const choose = (s: Scenario, seed?: number) => {
    setScenario(s);
    setPoints(generate(s, createRng(seed ?? 8900 + SCENARIOS.findIndex((x) => x.id === s))));
  };
  const move = (id: number, x: number, y: number) => setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, x, y } : p)));
  const add = (x: number, y: number) => setPoints((prev) => [...prev, { id: Math.max(0, ...prev.map((p) => p.id)) + 1, x, y }]);

  const ok = !("error" in res);
  const flagged = ok ? new Set([...res.diag.outliers, ...res.diag.influential]) : new Set<number>();

  const hist = useMemo(() => {
    if (!ok) return [];
    const bins = Array.from({ length: 12 }, (_, i) => ({ mid: -3 + 0.25 + i * 0.5, count: 0, density: 0, normal: 0 }));
    for (const s of res.diag.standardized) {
      const i = Math.min(11, Math.max(0, Math.floor((s + 3) / 0.5)));
      bins[i].count += 1;
    }
    const n = res.diag.standardized.length;
    return bins.map((b) => ({ ...b, label: fmt(b.mid, 2), density: b.count / (n * 0.5), normal: standardPdf(b.mid) }));
  }, [ok, res]);

  const checks = ok
    ? [
        {
          name: "线性关系",
          good: !(res.curvatureP < 0.05),
          detail: Number.isFinite(res.curvatureP)
            ? `残差对 (ŷ − ȳ)² 回归，弯曲项 P = ${fmtP(res.curvatureP)}。${res.curvatureP < 0.05 ? "残差呈明显的弯曲规律，模型漏掉了非线性关系。" : "没有发现明显的弯曲规律。"}`
            : "无法判断。",
        },
        {
          name: "等方差",
          good: !(res.diag.bp && res.diag.bp.p < 0.05),
          detail: res.diag.bp
            ? `Breusch–Pagan 检验 LM = ${fmt(res.diag.bp.lm, 3)}，df = ${res.diag.bp.df}，P = ${fmtP(res.diag.bp.p)}。${res.diag.bp.p < 0.05 ? "残差的波动随 x 改变（喇叭形），标准误和预测区间不可靠。" : "残差波动大致稳定。"}`
            : "无法计算。",
        },
        {
          name: "近似正态",
          good: res.diag.qqCorrelation >= res.qqCrit,
          detail: `QQ 图相关系数 = ${fmt(res.diag.qqCorrelation, 4)}（n = ${res.fit.n} 时约 ${fmt(res.qqCrit, 3)} 以上视为接近正态）。${res.diag.qqCorrelation >= res.qqCrit ? "点大致落在直线上。" : "点明显偏离直线，可能有偏斜或厚尾。"}`,
        },
        {
          name: "误差独立",
          good: res.diag.dw >= 1.5 && res.diag.dw <= 2.5,
          detail: `Durbin–Watson = ${fmt(res.diag.dw, 3)}（≈ 2 表示相邻残差不相关；< 1.5 提示正自相关）。${res.diag.dw < 1.5 ? "相邻残差同号聚集，可能存在时间趋势或漏掉的变量。" : res.diag.dw > 2.5 ? "相邻残差正负交替过于频繁（负自相关）。" : "没有发现明显自相关。"}`,
        },
        {
          name: "异常值 / 强影响点",
          good: res.diag.outliers.length === 0 && res.diag.influential.length === 0,
          detail: `|标准化残差| > 2：${res.diag.outliers.length ? res.diag.outliers.map((i) => `第 ${i + 1} 点`).join("、") : "无"}；Cook 距离 > 4/n = ${fmt(4 / res.fit.n, 3)}：${res.diag.influential.length ? res.diag.influential.map((i) => `第 ${i + 1} 点`).join("、") : "无"}。`,
        },
      ]
    : [];

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B]">数据情景</span>
          {SCENARIOS.map((s) => (
            <Chip key={s.id} active={scenario === s.id} onClick={() => choose(s.id)}>
              {s.label}
            </Chip>
          ))}
          <ActionButton onClick={() => choose(scenario, randomSeed())}>
            <Shuffle className="h-4 w-4" />
            重新抽样
          </ActionButton>
        </div>
        <p className="text-xs text-[#64748B]">{SCENARIOS.find((s) => s.id === scenario)?.hint}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B]">模型</span>
          <Chip active={degree === 1} onClick={() => setDegree(1)}>
            直线 ŷ = b₀ + b₁x
          </Chip>
          <Chip active={degree === 2} onClick={() => setDegree(2)}>
            二次曲线 ŷ = b₀ + b₁x + b₂x²
          </Chip>
        </div>
      </div>

      {!ok ? (
        <Notice tone="red">{res.error}</Notice>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="① 数据与拟合（可拖动点，点击空白处添加点）">
              <RegressionScatter
                points={points}
                onMove={move}
                onAdd={add}
                curve={res.predict}
                showResiduals
                highlight={flagged}
                xLabel="运行时间 x（小时）"
                yLabel="产量 y（件）"
                ariaLabel="数据散点与回归拟合"
              />
              <p className="text-xs text-[#64748B]">红点：标准化残差超过 ±2 或 Cook 距离较大的点。</p>
            </Panel>
            <Panel title="② 残差 vs 拟合值（最重要的一张图）">
              <MiniPlot
                points={res.fit.fitted.map((f, i) => ({ x: f, y: res.fit.residuals[i], color: flagged.has(i) ? "#DC2626" : "#2563EB" }))}
                curves={[{ pts: trendLine(res.fit.fitted, res.fit.residuals), color: "#F97316", width: 2 }]}
                hLines={[{ y: 0, color: "#334155", dash: "5 4" }]}
                yDomain={(() => {
                  const m = Math.max(...res.fit.residuals.map(Math.abs)) * 1.2 || 1;
                  return [-m, m] as [number, number];
                })()}
                xLabel="拟合值 ŷ"
                yLabel="残差 e = y − ŷ"
                ariaLabel="残差与拟合值散点图"
                height={300}
              />
              <p className="text-xs text-[#64748B]">橙线：残差的滑动平均。理想情况是点在 0 线上下随机散布，橙线接近水平；弯曲 → 非线性，喇叭形 → 异方差。</p>
            </Panel>
            <Panel title="③ 正态 QQ 图（标准化残差）">
              <MiniPlot
                points={res.diag.qq.map((p) => ({ x: p.theoretical, y: p.sample }))}
                diagonal
                xDomain={[-2.8, 2.8]}
                yDomain={(() => {
                  const m = Math.max(2.8, ...res.diag.qq.map((p) => Math.abs(p.sample))) * 1.05;
                  return [-m, m] as [number, number];
                })()}
                xLabel="标准正态理论分位数"
                yLabel="标准化残差"
                ariaLabel="残差正态 QQ 图"
                height={280}
              />
              <p className="text-xs text-[#64748B]">点越贴近虚线 y = x，残差越接近正态分布。两端翘起说明有厚尾或异常值。</p>
            </Panel>
            <Panel title="④ 残差直方图 与 残差 vs 观测顺序">
              <div className="h-[150px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={hist} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#64748B" }} interval={1} />
                    <YAxis tick={{ fontSize: 9, fill: "#64748B" }} />
                    <Tooltip formatter={(v) => fmt(Number(v), 3)} />
                    <Bar dataKey="density" name="标准化残差（密度）" fill="#93C5FD" isAnimationActive={false} />
                    <Line dataKey="normal" name="标准正态密度" stroke="#F97316" dot={false} strokeWidth={2} isAnimationActive={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <MiniPlot
                points={res.fit.residuals.map((e, i) => ({ x: i + 1, y: e, color: flagged.has(i) ? "#DC2626" : "#2563EB", r: 3.2 }))}
                curves={[{ pts: res.fit.residuals.map((e, i) => ({ x: i + 1, y: e })), color: "#94A3B8", width: 1 }]}
                hLines={[{ y: 0, color: "#334155", dash: "5 4" }]}
                xLabel="观测顺序（天）"
                yLabel="残差"
                ariaLabel="残差与观测顺序"
                height={170}
              />
            </Panel>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="样本数量 n" value={res.fit.n} />
            <StatCard label="R²" value={fmt(res.fit.r2, 4)} hint={`调整后 R² = ${fmt(res.fit.adjR2, 4)}`} />
            <StatCard label="残差标准误 σ̂" value={fmt(res.fit.sigma, 3)} tone="blue" />
            <StatCard label="SSE" value={fmt(res.fit.sse, 2)} />
            <StatCard label="Durbin–Watson" value={fmt(res.diag.dw, 3)} />
          </div>

          <Panel title="诊断报告（自动生成）">
            <ul className="space-y-2">
              {checks.map((c) => (
                <li key={c.name} className={`rounded-lg border px-3 py-2 text-sm leading-7 ${c.good ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]" : "border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]"}`}>
                  <span className="font-semibold">
                    {c.good ? "✔" : "✘"} {c.name}：
                  </span>
                  {c.detail}
                </li>
              ))}
            </ul>
            {degree === 1 && res.curvatureP < 0.05 ? (
              <div className="mt-2">
                <Notice tone="blue">建议：切换到「二次曲线」模型，观察残差图的弯曲是否消失、σ̂ 是否明显减小。</Notice>
              </div>
            ) : null}
            {res.diag.bp && res.diag.bp.p < 0.05 ? (
              <div className="mt-2">
                <Notice tone="blue">建议：可以对 y 取对数、使用加权最小二乘或稳健标准误；预测区间需要随 x 变宽。</Notice>
              </div>
            ) : null}
          </Panel>

          <Panel title="逐点诊断表">
            <div className="max-h-[320px] overflow-auto">
              <table className="w-full min-w-[620px] text-xs tabular-nums">
                <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-2 py-1 text-left">#</th>
                    <th className="px-2 py-1">x</th>
                    <th className="px-2 py-1">y</th>
                    <th className="px-2 py-1">ŷ</th>
                    <th className="px-2 py-1">残差 e</th>
                    <th className="px-2 py-1">标准化残差</th>
                    <th className="px-2 py-1">杠杆值 h</th>
                    <th className="px-2 py-1">Cook 距离</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((p, i) => (
                    <tr key={p.id} className={`border-t border-[#F1F5F9] text-center ${flagged.has(i) ? "bg-[#FEF2F2]" : ""}`}>
                      <td className="px-2 py-1 text-left text-[#64748B]">{i + 1}</td>
                      <td className="px-2 py-1">{fmt(p.x, 1)}</td>
                      <td className="px-2 py-1">{fmt(p.y, 1)}</td>
                      <td className="px-2 py-1">{fmt(res.fit.fitted[i], 2)}</td>
                      <td className="px-2 py-1">{fmt(res.fit.residuals[i], 2)}</td>
                      <td className={`px-2 py-1 ${Math.abs(res.diag.standardized[i]) > 2 ? "font-semibold text-[#DC2626]" : ""}`}>{fmt(res.diag.standardized[i], 2)}</td>
                      <td className={`px-2 py-1 ${res.fit.leverage[i] > (2 * res.fit.rank) / res.fit.n ? "font-semibold text-[#EA580C]" : ""}`}>{fmt(res.fit.leverage[i], 3)}</td>
                      <td className={`px-2 py-1 ${res.diag.cooks[i] > 4 / res.fit.n ? "font-semibold text-[#DC2626]" : ""}`}>{fmt(res.diag.cooks[i], 3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs leading-6 text-[#64748B]">
              标准化残差 = eᵢ / (σ̂√(1 − hᵢ))；杠杆值 hᵢ 衡量 xᵢ 离数据中心有多远（&gt; 2p/n 偏高）；Cook 距离衡量删掉这个点后整条回归线会移动多少。
            </p>
          </Panel>
        </>
      )}
    </div>
  );
}
