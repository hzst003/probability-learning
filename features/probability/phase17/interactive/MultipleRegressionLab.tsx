"use client";

import "katex/dist/katex.min.css";
import { useMemo, useRef, useState } from "react";
import { BlockMath } from "react-katex";
import { Brain, Plus, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, normal, randomSeed } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { Panel } from "../../phase16/components/LabParts";
import { fmtP, texNum } from "../../phase16/utils/statistical-distributions";
import { MiniPlot } from "../components/MiniPlot";
import { LabeledNum, NumInput } from "../components/NumInput";
import { ols, predictOls, vifs, type OlsResult } from "../utils/regression";

interface SalesRow {
  id: number;
  ad: number;
  price: number;
  staff: number;
  sales: number;
}

type Key = "ad" | "price" | "staff";

export const SALES_DATA: [number, number, number, number][] = [
  [10, 50, 5, 120],
  [15, 48, 6, 145],
  [20, 45, 7, 175],
  [25, 50, 8, 185],
  [30, 42, 9, 225],
  [35, 40, 10, 250],
  [40, 45, 11, 265],
  [45, 38, 12, 310],
];

const VARS: { key: Key; name: string; unit: string; symbol: string }[] = [
  { key: "ad", name: "广告投入", unit: "万元", symbol: "x₁" },
  { key: "price", name: "产品价格", unit: "元", symbol: "x₂" },
  { key: "staff", name: "销售人员", unit: "人", symbol: "x₃" },
];

const toRows = (data: [number, number, number, number][]): SalesRow[] => data.map(([ad, price, staff, sales], i) => ({ id: i + 1, ad, price, staff, sales }));

function simulate(): SalesRow[] {
  const rng = createRng(randomSeed());
  const n = 12 + Math.floor(rng() * 5);
  return Array.from({ length: n }, (_, i) => {
    const ad = Math.round(5 + rng() * 45);
    const price = Math.round(35 + rng() * 20);
    const staff = Math.max(1, Math.round(4 + ad / 6 + normal(0, 1.6, rng)));
    const sales = Math.round(50 + 4 * ad - 2.2 * price + 7 * staff + normal(0, 8, rng) + 100);
    return { id: i + 1, ad, price, staff, sales };
  });
}

interface Trained {
  fit: OlsResult;
  vif: number[];
  ranges: [number, number][];
  means: number[];
  signature: string;
  n: number;
}

const signatureOf = (rows: SalesRow[]) => JSON.stringify(rows.map((r) => [r.ad, r.price, r.staff, r.sales]));

function train(rows: SalesRow[]): Trained | { error: string } {
  const cols = VARS.map((v) => rows.map((r) => r[v.key]));
  const fit = ols(cols, rows.map((r) => r.sales), VARS.map((v) => v.name));
  if (!fit.ok) return { error: fit.message };
  return {
    fit,
    vif: vifs(cols),
    ranges: cols.map((c) => [Math.min(...c), Math.max(...c)]),
    means: cols.map((c) => c.reduce((a, b) => a + b, 0) / c.length),
    signature: signatureOf(rows),
    n: rows.length,
  };
}

/** 第 88 课：多因素销售预测器 */
export function MultipleRegressionLab() {
  const [rows, setRows] = useState<SalesRow[]>(() => toRows(SALES_DATA));
  const [model, setModel] = useState<Trained | { error: string } | null>(null);
  const [input, setInput] = useState<Record<Key, number>>({ ad: 30, price: 45, staff: 9 });
  const [effectVar, setEffectVar] = useState<Key>("ad");
  const nextId = useRef(100);

  const dirty = model !== null && "fit" in model && model.signature !== signatureOf(rows);
  const update = (id: number, key: keyof SalesRow, v: number) => setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [key]: v } : r)));
  const add = () => {
    nextId.current += 1;
    const last = rows[rows.length - 1];
    setRows((prev) => [...prev, last ? { ...last, id: nextId.current } : { id: nextId.current, ad: 20, price: 45, staff: 7, sales: 170 }]);
  };

  const trained = model && "fit" in model ? model : null;
  const fit = trained?.fit ?? null;
  const prediction = fit ? predictOls(fit, VARS.map((v) => input[v.key])) : null;
  const outside = trained ? VARS.filter((v, j) => input[v.key] < trained.ranges[j][0] || input[v.key] > trained.ranges[j][1]) : [];
  const coefOf = (j: number) => fit?.coef[j + 1].estimate ?? null;

  const effect = useMemo(() => {
    if (!trained) return null;
    const j = VARS.findIndex((v) => v.key === effectVar);
    const [lo, hi] = trained.ranges[j];
    const span = hi - lo || 1;
    const from = lo - span * 0.2;
    const to = hi + span * 0.2;
    const row = (val: number) => VARS.map((v, k) => (k === j ? val : input[v.key]));
    return {
      j,
      from,
      to,
      f: (val: number) => predictOls(trained.fit, row(val)).yHat,
      lower: (val: number) => predictOls(trained.fit, row(val)).pi[0],
      upper: (val: number) => predictOls(trained.fit, row(val)).pi[1],
    };
  }, [trained, effectVar, input]);

  const equation = fit
    ? `ŷ = ${fmt(fit.coef[0].estimate ?? 0, 3)}${VARS.map((v, j) => {
        const c = coefOf(j);
        return c === null ? "" : ` ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c), 3)}·${v.name}`;
      }).join("")}`
    : "";

  const matrixTex = useMemo(() => {
    const shown = rows.slice(0, 8);
    const more = rows.length > 8;
    const xRows = shown.map((r) => `1 & ${r.ad} & ${r.price} & ${r.staff}`).join("\\\\");
    const yRows = shown.map((r) => `${r.sales}`).join("\\\\");
    const dots = more ? "\\\\ \\vdots & \\vdots & \\vdots & \\vdots" : "";
    return `Y=\\begin{bmatrix}${yRows}${more ? "\\\\ \\vdots" : ""}\\end{bmatrix}_{${rows.length}\\times1},\\quad X=\\begin{bmatrix}${xRows}${dots}\\end{bmatrix}_{${rows.length}\\times4}`;
  }, [rows]);

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <ActionButton onClick={add}>
          <Plus className="h-4 w-4" />
          添加销售数据
        </ActionButton>
        <ActionButton onClick={() => setRows(simulate())}>
          <Shuffle className="h-4 w-4" />
          生成模拟数据
        </ActionButton>
        <ActionButton onClick={() => setRows(toRows(SALES_DATA))}>
          <RotateCcw className="h-4 w-4" />
          恢复教材数据
        </ActionButton>
        <div className="sm:ml-auto">
          <ActionButton variant="primary" onClick={() => setModel(train(rows))}>
            <Brain className="h-4 w-4" />
            训练回归模型
          </ActionButton>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title={`销售数据（${rows.length} 个月，可直接修改）`}>
          <div className="max-h-[380px] overflow-auto">
            <table className="w-full min-w-[420px] text-xs tabular-nums">
              <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-1 py-1 text-left">#</th>
                  <th className="px-1 py-1">广告（万元）</th>
                  <th className="px-1 py-1">价格（元）</th>
                  <th className="px-1 py-1">人员（人）</th>
                  <th className="px-1 py-1">销售额（万元）</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id} className="border-t border-[#F1F5F9]">
                    <td className="px-1 py-1 text-[#64748B]">{i + 1}</td>
                    {(["ad", "price", "staff", "sales"] as const).map((k) => (
                      <td key={k} className="px-1 py-1">
                        <NumInput value={r[k]} onCommit={(v) => update(r.id, k, v)} label={`第 ${i + 1} 行 ${k}`} step={1} />
                      </td>
                    ))}
                    <td className="px-1 py-1">
                      <button type="button" onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label={`删除第 ${i + 1} 行`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="矩阵表达 Y = Xβ + ε">
          <div className="overflow-x-auto text-sm">
            <BlockMath math={matrixTex} />
          </div>
          <p className="text-xs leading-6 text-[#64748B]">
            X 的第一列全是 1，对应截距 b₀；后三列依次是广告投入、产品价格、销售人员。β = (b₀, b₁, b₂, b₃)ᵀ 是待估计的系数向量，ε 是误差向量。最小二乘求 β̂ = argmin ‖Y − Xβ‖²。
          </p>
          {fit ? (
            <div className="mt-2 overflow-x-auto text-sm">
              <BlockMath
                math={`\\hat\\beta=\\begin{bmatrix}${fit.coef.map((c) => (c.estimate === null ? "\\text{无法识别}" : texNum(c.estimate, 4))).join("\\\\")}\\end{bmatrix},\\quad \\operatorname{rank}(X)=${fit.rank}`}
              />
            </div>
          ) : null}
        </Panel>
      </div>

      {model === null ? (
        <Notice tone="blue">修改好数据后，点击右上角「训练回归模型」。系统用 Householder QR 分解求最小二乘解，并逐列检查是否存在完全共线（XᵀX 不可逆）。</Notice>
      ) : "error" in model ? (
        <Notice tone="red">{model.error}</Notice>
      ) : (
        <>
          {dirty ? <Notice tone="orange">数据已修改，下面仍是上一次训练的结果。请重新点击「训练回归模型」。</Notice> : null}
          {fit && fit.dropped.length > 0 ? (
            <Notice tone="red">
              <span className="font-semibold">检测到完全共线：</span>
              设计矩阵 X 有 {fit.columns} 列，但秩只有 {fit.rank}，XᵀX 不可逆，(XᵀX)⁻¹XᵀY 无法计算。
              「{fit.dropped.join("、")}」可以由前面的变量精确表示出来（教材数据中 销售人员 = 3 + 广告投入 / 5），模型无法区分它们各自的作用，因此自动从模型中去掉，系数记为“无法识别”。
              广告投入的系数实际上是“广告 + 随之同步增加的销售人员”的合并效果。点击「生成模拟数据」可以得到人员不完全随广告变化的数据。
            </Notice>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard label="样本数量 n" value={trained?.n ?? "—"} />
            <StatCard label="R²" value={fmt(fit?.r2 ?? Number.NaN, 4)} tone="blue" />
            <StatCard label="调整后 R²" value={fmt(fit?.adjR2 ?? Number.NaN, 4)} tone="blue" hint="1 − (1 − R²)(n − 1)/(n − p)" />
            <StatCard label="RMSE" value={fmt(fit?.rmse ?? Number.NaN, 3)} hint="√(SSE / n)，单位：万元" />
            <StatCard label="MAE" value={fmt(fit?.mae ?? Number.NaN, 3)} hint="平均绝对误差" />
            <StatCard label="残差标准误 σ̂" value={fmt(fit?.sigma ?? Number.NaN, 3)} hint={`√(SSE / (n − ${fit?.rank}))`} />
          </div>

          <Panel title="回归方程与系数">
            <p className="mb-3 rounded-lg bg-[#EFF6FF] px-3 py-2 text-sm font-semibold text-[#1D4ED8]">{equation}</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm tabular-nums">
                <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-2 py-1 text-left">变量</th>
                    <th className="px-2 py-1">系数</th>
                    <th className="px-2 py-1">标准误</th>
                    <th className="px-2 py-1">t</th>
                    <th className="px-2 py-1">P 值</th>
                    <th className="px-2 py-1">95% 置信区间</th>
                    <th className="px-2 py-1">VIF</th>
                    <th className="px-2 py-1 text-left">含义（其他变量保持不变）</th>
                  </tr>
                </thead>
                <tbody>
                  {fit?.coef.map((c, j) => {
                    const v = j > 0 ? VARS[j - 1] : null;
                    const vif = j > 0 ? trained?.vif[j - 1] : null;
                    return (
                      <tr key={c.name} className="border-t border-[#F1F5F9] text-center">
                        <td className="px-2 py-1 text-left font-medium">{c.name}</td>
                        <td className="px-2 py-1 font-semibold text-[#1D4ED8]">{c.estimate === null ? "无法识别" : fmt(c.estimate, 4)}</td>
                        <td className="px-2 py-1">{fmt(c.se, 4)}</td>
                        <td className="px-2 py-1">{fmt(c.t, 3)}</td>
                        <td className="px-2 py-1">{c.estimate === null ? "—" : fmtP(c.p)}</td>
                        <td className="px-2 py-1">{c.estimate === null ? "—" : `[${fmt(c.ci[0], 3)}, ${fmt(c.ci[1], 3)}]`}</td>
                        <td className={`px-2 py-1 ${vif !== null && vif !== undefined && vif > 10 ? "font-semibold text-[#DC2626]" : vif !== null && vif !== undefined && vif > 5 ? "text-[#EA580C]" : ""}`}>
                          {vif === null || vif === undefined ? "" : Number.isFinite(vif) ? fmt(vif, 2) : "∞"}
                        </td>
                        <td className="px-2 py-1 text-left text-xs text-[#475569]">
                          {v === null
                            ? "所有自变量为 0 时的预测值（通常只起定位作用）"
                            : c.estimate === null
                              ? "与其他变量完全共线，无法单独估计"
                              : `${v.name}每增加 1 ${v.unit}，预测销售额平均${c.estimate >= 0 ? "增加" : "减少"} ${fmt(Math.abs(c.estimate), 2)} 万元`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs leading-6 text-[#64748B]">
              VIF（方差膨胀因子）= 1 / (1 − R²ⱼ)，R²ⱼ 是该变量对其他自变量回归的决定系数。VIF &gt; 5 提示较强共线，&gt; 10 提示严重共线，系数可能很不稳定；∞ 表示完全共线。
            </p>
          </Panel>

          {fit && prediction ? (
            <Panel title="预测实验">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[260px_minmax(0,1fr)]">
                <div className="space-y-2">
                  {VARS.map((v) => (
                    <LabeledNum key={v.key} label={v.name} unit={v.unit} value={input[v.key]} onCommit={(val) => setInput((p) => ({ ...p, [v.key]: val }))} step={1} />
                  ))}
                </div>
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <StatCard label="预测销售额" value={`${fmt(prediction.yHat, 2)} 万元`} tone={outside.length ? "orange" : "blue"} />
                    <StatCard label="平均销售额 95% 置信区间" value={`${fmt(prediction.ci[0], 1)} ～ ${fmt(prediction.ci[1], 1)}`} />
                    <StatCard label="单月销售额 95% 预测区间" value={`${fmt(prediction.pi[0], 1)} ～ ${fmt(prediction.pi[1], 1)}`} />
                  </div>
                  {outside.length ? (
                    <Notice tone="orange">
                      外推提醒：{outside.map((v) => v.name).join("、")}超出了训练数据范围（
                      {outside.map((v) => `${v.name} ${trained!.ranges[VARS.indexOf(v)][0]}～${trained!.ranges[VARS.indexOf(v)][1]}`).join("，")}），预测可靠性下降。
                    </Notice>
                  ) : null}
                  {fit.dropped.length > 0 ? (
                    <Notice tone="orange">当前模型去掉了「{fit.dropped.join("、")}」，你输入的这个值不会影响预测。只有当新数据仍满足训练数据中的共线关系时，预测才有意义。</Notice>
                  ) : null}
                </div>
              </div>
            </Panel>
          ) : null}

          {effect ? (
            <Panel title="变量影响分析：固定其他变量，只调整一个变量">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {VARS.map((v) => (
                  <Chip key={v.key} active={effectVar === v.key} onClick={() => setEffectVar(v.key)}>
                    调整{v.name}
                  </Chip>
                ))}
              </div>
              <label className="block text-sm text-[#334155]">
                <span className="flex justify-between text-xs text-[#64748B]">
                  <span>
                    {VARS[effect.j].name}（其他变量固定为：{VARS.filter((_, k) => k !== effect.j).map((v) => `${v.name} ${input[v.key]} ${v.unit}`).join("，")}）
                  </span>
                  <span className="font-semibold tabular-nums text-[#0F172A]">
                    {input[effectVar]} {VARS[effect.j].unit}
                  </span>
                </span>
                <input
                  type="range"
                  min={Math.floor(effect.from)}
                  max={Math.ceil(effect.to)}
                  step={1}
                  value={input[effectVar]}
                  onChange={(e) => setInput((p) => ({ ...p, [effectVar]: Number(e.target.value) }))}
                  className="mt-1 w-full accent-[#2563EB]"
                  aria-label={`调整${VARS[effect.j].name}`}
                />
              </label>
              <MiniPlot
                curves={[{ f: effect.f, color: "#2563EB", width: 2.5 }]}
                bands={[{ lower: effect.lower, upper: effect.upper, color: "#2563EB", opacity: 0.12 }]}
                points={[{ x: input[effectVar], y: effect.f(input[effectVar]), color: "#F97316", r: 6 }]}
                shades={[
                  { x0: Math.floor(effect.from), x1: trained!.ranges[effect.j][0], color: "#FFEDD5" },
                  { x0: trained!.ranges[effect.j][1], x1: Math.ceil(effect.to), color: "#FFEDD5" },
                ]}
                xDomain={[Math.floor(effect.from), Math.ceil(effect.to)]}
                yDomain={(() => {
                  const vals = [effect.lower(effect.from), effect.upper(effect.from), effect.lower(effect.to), effect.upper(effect.to)];
                  const lo = Math.min(...vals);
                  const hi = Math.max(...vals);
                  const pad = (hi - lo) * 0.1 || 10;
                  return [lo - pad, hi + pad] as [number, number];
                })()}
                xLabel={`${VARS[effect.j].name}（${VARS[effect.j].unit}）`}
                yLabel="预测销售额（万元）"
                ariaLabel="单个变量变化时的预测销售额"
                height={250}
              />
              <p className="mt-1 text-sm leading-7 text-[#334155]">
                {coefOf(effect.j) === null
                  ? `${VARS[effect.j].name}已被模型剔除，改变它不影响预测（直线是水平的）。`
                  : `直线斜率 = ${VARS[effect.j].name}的回归系数 ${fmt(coefOf(effect.j)!, 3)}：在其他变量保持不变时，${VARS[effect.j].name}每增加 1 ${VARS[effect.j].unit}，预测销售额平均${coefOf(effect.j)! >= 0 ? "增加" : "减少"} ${fmt(Math.abs(coefOf(effect.j)!), 3)} 万元。阴影带为 95% 预测区间，浅橙色为训练数据范围之外。`}
              </p>
            </Panel>
          ) : null}

          <Notice tone="orange">
            <span className="font-semibold">回归系数 ≠ 因果效应。</span>
            系数描述的是模型中的条件关联：“其他变量不变时，销售额平均相差多少”。如果遗漏了重要因素（季节、竞争对手、促销），或者变量之间高度相关，系数可能有偏或很不稳定（看标准误和 VIF）。要回答“多投 1 万元广告能多卖多少”，需要随机实验或专门的因果分析。
          </Notice>
        </>
      )}
    </div>
  );
}
