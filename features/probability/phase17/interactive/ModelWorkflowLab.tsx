"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Shuffle, Split } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, normal, randomSeed } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { Panel } from "../../phase16/components/LabParts";
import { fmtP } from "../../phase16/utils/statistical-distributions";
import { MiniPlot } from "../components/MiniPlot";
import { LabeledNum } from "../components/NumInput";
import { correlation, diagnose, ols, predictOls, type OlsResult } from "../utils/regression";

/** 车间 20 天记录：运行时间（小时）、车间温度（℃）、操作员经验（年）、日产量（件） */
export const WORKSHOP_DATA: [number, number, number, number][] = [
  [11.5, 18, 4, 177],
  [10.5, 30, 4, 166],
  [9, 25, 4, 147],
  [8, 23, 4, 125],
  [10.5, 20, 2, 157],
  [9, 22, 2, 133],
  [7, 22, 7, 131],
  [6.5, 28, 5, 115],
  [7.5, 27, 2, 128],
  [9, 28, 1, 142],
  [6.5, 30, 4, 106],
  [8, 20, 6, 134],
  [11, 22, 4, 163],
  [8, 23, 3, 127],
  [9.5, 27, 6, 148],
  [9, 27, 3, 144],
  [6.5, 18, 3, 117],
  [11, 21, 1, 149],
  [10.5, 21, 2, 154],
  [9.5, 22, 4, 151],
];

const VARS = [
  { name: "运行时间", unit: "小时" },
  { name: "车间温度", unit: "℃" },
  { name: "操作员经验", unit: "年" },
] as const;

type Row = [number, number, number, number];

function simulate(): Row[] {
  const rng = createRng(randomSeed());
  return Array.from({ length: 20 + Math.floor(rng() * 11) }, () => {
    const h = Math.round((6 + 6 * rng()) * 2) / 2;
    const t = Math.round(18 + 14 * rng());
    const e = Math.round(1 + 9 * rng());
    return [h, t, e, Math.round(30 + 11 * h + 3 * e + normal(0, 5, rng))] as Row;
  });
}

interface ModelSummary {
  vars: number[];
  label: string;
  fit: OlsResult;
  /** 留一交叉验证 RMSE：√(Σ(eᵢ/(1 − hᵢ))² / n) */
  loocv: number;
  aic: number;
}

function fitSubset(rows: Row[], vars: number[]): ModelSummary | null {
  const fit = ols(
    vars.map((j) => rows.map((r) => r[j])),
    rows.map((r) => r[3]),
    vars.map((j) => VARS[j].name),
  );
  if (!fit.ok) return null;
  const press = fit.residuals.reduce((s, e, i) => s + (fit.leverage[i] < 1 - 1e-12 ? (e / (1 - fit.leverage[i])) ** 2 : Infinity), 0);
  return {
    vars,
    label: vars.length ? vars.map((j) => VARS[j].name).join(" + ") : "只有截距",
    fit,
    loocv: Math.sqrt(press / fit.n),
    aic: fit.n * Math.log(fit.sse / fit.n) + 2 * fit.rank,
  };
}

const SUBSETS = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];

function shuffleIndices(n: number, seed: number): number[] {
  const rng = createRng(seed);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

/** 第 90 课：生产数据分析工作台 */
export function ModelWorkflowLab() {
  const [data, setData] = useState<Row[]>(WORKSHOP_DATA);
  const [selected, setSelected] = useState<number[]>([0, 1, 2]);
  const [excluded, setExcluded] = useState<number[]>([]);
  const [testRatio, setTestRatio] = useState(0.25);
  const [splitSeed, setSplitSeed] = useState(9010);
  const [input, setInput] = useState<[number, number, number]>([10, 24, 5]);

  const rows = useMemo(() => data.filter((_, i) => !excluded.includes(i)), [data, excluded]);
  const current = useMemo(() => fitSubset(rows, selected), [rows, selected]);
  const models = useMemo(() => SUBSETS.map((v) => fitSubset(rows, v)).filter((m): m is ModelSummary => m !== null), [rows]);
  const bestLoocv = models.length ? models.reduce((a, b) => (b.loocv < a.loocv ? b : a)) : null;

  const describe = useMemo(
    () =>
      [0, 1, 2, 3].map((j) => {
        const col = rows.map((r) => r[j]);
        const m = col.reduce((a, b) => a + b, 0) / col.length;
        const sd = Math.sqrt(col.reduce((a, v) => a + (v - m) ** 2, 0) / Math.max(1, col.length - 1));
        return { mean: m, sd, min: Math.min(...col), max: Math.max(...col), r: j < 3 ? correlation(col, rows.map((r) => r[3])) : 1 };
      }),
    [rows],
  );

  const diag = useMemo(() => (current ? diagnose(current.fit, selected.map((j) => rows.map((r) => r[j]))) : null), [current, selected, rows]);

  const holdout = useMemo(() => {
    const n = rows.length;
    const nTest = Math.max(2, Math.round(n * testRatio));
    const idx = shuffleIndices(n, splitSeed);
    const testIdx = idx.slice(0, nTest);
    const train = idx.slice(nTest).map((i) => rows[i]);
    const test = testIdx.map((i) => rows[i]);
    const m = fitSubset(train, selected);
    if (!m) return null;
    const testErr = test.map((r) => r[3] - predictOls(m.fit, selected.map((j) => r[j])).yHat);
    return {
      nTrain: train.length,
      nTest: test.length,
      trainRmse: m.fit.rmse,
      testRmse: Math.sqrt(testErr.reduce((s, e) => s + e * e, 0) / testErr.length),
      testMae: testErr.reduce((s, e) => s + Math.abs(e), 0) / testErr.length,
      testIdx: new Set(testIdx),
    };
  }, [rows, selected, testRatio, splitSeed]);

  const prediction = current ? predictOls(current.fit, selected.map((j) => input[j])) : null;
  const outside = selected.filter((j) => input[j] < describe[j].min || input[j] > describe[j].max);

  const toggleVar = (j: number) => setSelected((prev) => (prev.includes(j) ? prev.filter((v) => v !== j) : [...prev, j].sort()));
  const toggleRow = (i: number) => setExcluded((prev) => (prev.includes(i) ? prev.filter((v) => v !== i) : [...prev, i]));

  const report = (() => {
    if (!current || !diag || !holdout) return [];
    const f = current.fit;
    const lines: string[] = [];
    lines.push(`数据：${rows.length} 天生产记录${excluded.length ? `（已排除 ${excluded.length} 天）` : ""}，因变量为日产量。`);
    lines.push(
      `模型：${current.label}。整体 F = ${fmt(f.fStat, 2)}，P = ${fmtP(f.fP)}；R² = ${fmt(f.r2, 3)}，调整后 R² = ${fmt(f.adjR2, 3)}，残差标准误 σ̂ = ${fmt(f.sigma, 2)} 件。`,
    );
    f.coef.slice(1).forEach((c, k) => {
      if (c.estimate === null) return;
      const v = VARS[selected[k]];
      lines.push(
        `${v.name}：系数 ${fmt(c.estimate, 3)}（95% CI [${fmt(c.ci[0], 2)}, ${fmt(c.ci[1], 2)}]，P = ${fmtP(c.p)}）——其他变量不变时，${v.name}每增加 1 ${v.unit}，日产量平均${c.estimate >= 0 ? "增加" : "减少"} ${fmt(Math.abs(c.estimate), 2)} 件${c.p > 0.05 ? "；但统计上不显著，置信区间包含 0" : ""}。`,
      );
    });
    lines.push(
      `诊断：Durbin–Watson = ${fmt(diag.dw, 2)}${diag.dw < 1.5 ? "（提示自相关）" : ""}；Breusch–Pagan P = ${diag.bp ? fmtP(diag.bp.p) : "—"}${diag.bp && diag.bp.p < 0.05 ? "（提示异方差）" : ""}；${diag.outliers.length ? `第 ${diag.outliers.map((i) => i + 1).join("、")} 条记录的标准化残差超过 ±2，需要核实` : "没有明显异常值"}。`,
    );
    lines.push(
      `验证：留一交叉验证 RMSE = ${fmt(current.loocv, 2)} 件；随机留出 ${holdout.nTest} 天作为测试集，测试 RMSE = ${fmt(holdout.testRmse, 2)} 件（训练 RMSE = ${fmt(holdout.trainRmse, 2)}）。${bestLoocv && bestLoocv.label !== current.label ? `按留一交叉验证，「${bestLoocv.label}」的预测误差更小（${fmt(bestLoocv.loocv, 2)}）。` : "在 7 个候选模型中，当前模型的留一交叉验证误差最小。"}`,
    );
    if (prediction) {
      lines.push(
        `预测：${selected.map((j) => `${VARS[j].name} ${input[j]} ${VARS[j].unit}`).join("、")} 时，预计日产量 ${fmt(prediction.yHat, 1)} 件，95% 预测区间 ${fmt(prediction.pi[0], 1)} ～ ${fmt(prediction.pi[1], 1)} 件${outside.length ? "（存在外推，需谨慎）" : ""}。`,
      );
    }
    lines.push("局限：这是观察数据，系数是条件关联而不是因果效应；样本只覆盖观测范围内的工况；模型需要随新数据定期复核。");
    return lines;
  })();

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <span className="text-xs font-medium text-[#64748B]">纳入模型的变量</span>
        {VARS.map((v, j) => (
          <Chip key={v.name} active={selected.includes(j)} onClick={() => toggleVar(j)}>
            {v.name}
          </Chip>
        ))}
        <span className="mx-1 hidden h-6 w-px bg-[#E2E8F0] sm:block" />
        <ActionButton
          onClick={() => {
            setData(simulate());
            setExcluded([]);
          }}
        >
          <Shuffle className="h-4 w-4" />
          生成新的模拟数据
        </ActionButton>
        <ActionButton
          onClick={() => {
            setData(WORKSHOP_DATA);
            setExcluded([]);
            setSelected([0, 1, 2]);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复教材数据
        </ActionButton>
      </div>

      <Panel title="第 1 步：描述统计与相关分析">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm tabular-nums">
            <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
              <tr>
                <th className="px-2 py-1 text-left">变量</th>
                <th className="px-2 py-1">均值</th>
                <th className="px-2 py-1">标准差</th>
                <th className="px-2 py-1">最小值</th>
                <th className="px-2 py-1">最大值</th>
                <th className="px-2 py-1">与日产量的相关系数 r</th>
              </tr>
            </thead>
            <tbody>
              {[...VARS.map((v) => `${v.name}（${v.unit}）`), "日产量（件）"].map((name, j) => (
                <tr key={name} className="border-t border-[#F1F5F9] text-center">
                  <td className="px-2 py-1 text-left font-medium">{name}</td>
                  <td className="px-2 py-1">{fmt(describe[j].mean, 2)}</td>
                  <td className="px-2 py-1">{fmt(describe[j].sd, 2)}</td>
                  <td className="px-2 py-1">{fmt(describe[j].min, 1)}</td>
                  <td className="px-2 py-1">{fmt(describe[j].max, 1)}</td>
                  <td className="px-2 py-1 font-semibold text-[#1D4ED8]">{j < 3 ? fmt(describe[j].r, 3) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs leading-6 text-[#64748B]">
          相关系数只看两个变量；操作员经验单独看与产量几乎无关甚至略负，但它与运行时间有关联，放进多元模型后才显示出“控制运行时间后”的作用。
        </p>
      </Panel>

      {!current ? (
        <Notice tone="red">当前数据无法拟合所选模型，请检查数据或增加样本。</Notice>
      ) : (
        <>
          <Panel title={`第 2 步：拟合与显著性检验（${current.label}）`}>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <StatCard label="样本数量 n" value={current.fit.n} />
              <StatCard label="R²" value={fmt(current.fit.r2, 4)} tone="blue" />
              <StatCard label="调整后 R²" value={fmt(current.fit.adjR2, 4)} tone="blue" />
              <StatCard label="σ̂（件）" value={fmt(current.fit.sigma, 3)} />
              <StatCard label="整体 F 检验" value={fmt(current.fit.fStat, 2)} hint={`df = (${current.fit.rank - 1}, ${current.fit.dfResid})，P = ${fmtP(current.fit.fP)}`} />
              <StatCard label="AIC" value={fmt(current.aic, 2)} hint="越小越好（兼顾拟合与简洁）" />
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[600px] text-sm tabular-nums">
                <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-2 py-1 text-left">变量</th>
                    <th className="px-2 py-1">系数</th>
                    <th className="px-2 py-1">标准误</th>
                    <th className="px-2 py-1">t</th>
                    <th className="px-2 py-1">P 值</th>
                    <th className="px-2 py-1">95% 置信区间</th>
                    <th className="px-2 py-1">结论（α = 0.05）</th>
                  </tr>
                </thead>
                <tbody>
                  {current.fit.coef.map((c) => (
                    <tr key={c.name} className="border-t border-[#F1F5F9] text-center">
                      <td className="px-2 py-1 text-left font-medium">{c.name}</td>
                      <td className="px-2 py-1 font-semibold text-[#1D4ED8]">{c.estimate === null ? "无法识别" : fmt(c.estimate, 4)}</td>
                      <td className="px-2 py-1">{fmt(c.se, 4)}</td>
                      <td className="px-2 py-1">{fmt(c.t, 3)}</td>
                      <td className="px-2 py-1">{fmtP(c.p)}</td>
                      <td className="px-2 py-1">[{fmt(c.ci[0], 3)}, {fmt(c.ci[1], 3)}]</td>
                      <td className={`px-2 py-1 ${c.p <= 0.05 ? "text-[#166534]" : "text-[#9A3412]"}`}>{c.name === "截距" ? "—" : c.p <= 0.05 ? "显著" : "不显著，可考虑去掉"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="第 3 步：模型比较（7 个候选模型，点击行可切换）">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm tabular-nums">
                <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-2 py-1 text-left">模型中的变量</th>
                    <th className="px-2 py-1">R²</th>
                    <th className="px-2 py-1">调整后 R²</th>
                    <th className="px-2 py-1">AIC</th>
                    <th className="px-2 py-1">留一交叉验证 RMSE</th>
                  </tr>
                </thead>
                <tbody>
                  {models.map((m) => {
                    const active = m.label === current.label;
                    return (
                      <tr
                        key={m.label}
                        onClick={() => setSelected(m.vars)}
                        className={`cursor-pointer border-t border-[#F1F5F9] text-center hover:bg-[#EFF6FF] ${active ? "bg-[#DBEAFE]" : ""}`}
                      >
                        <td className="px-2 py-1 text-left">
                          {m.label}
                          {bestLoocv && m.label === bestLoocv.label ? <span className="ml-2 rounded bg-[#16A34A] px-1.5 py-0.5 text-[10px] text-white">预测最好</span> : null}
                        </td>
                        <td className="px-2 py-1">{fmt(m.fit.r2, 4)}</td>
                        <td className="px-2 py-1">{fmt(m.fit.adjR2, 4)}</td>
                        <td className="px-2 py-1">{fmt(m.aic, 2)}</td>
                        <td className="px-2 py-1 font-semibold">{fmt(m.loocv, 3)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs leading-6 text-[#64748B]">
              R² 只会随变量增加而增加（或不变），不能用来挑模型。调整后 R²、AIC、交叉验证误差都会惩罚“无用的变量”。留一交叉验证：每次留出 1 天，用其余天数建模预测它，对 OLS 有精确公式 eᵢ / (1 − hᵢ)。
            </p>
          </Panel>

          {diag ? (
            <Panel title="第 4 步：残差诊断（点击表格中的行可排除 / 恢复该天）">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                <MiniPlot
                  points={current.fit.fitted.map((f, i) => ({ x: f, y: current.fit.residuals[i], color: diag.outliers.includes(i) ? "#DC2626" : "#2563EB" }))}
                  hLines={[
                    { y: 0, color: "#334155", dash: "5 4" },
                    { y: 2 * current.fit.sigma, color: "#F97316", dash: "3 3", label: "+2σ̂" },
                    { y: -2 * current.fit.sigma, color: "#F97316", dash: "3 3", label: "−2σ̂" },
                  ]}
                  xLabel="拟合值（件）"
                  yLabel="残差（件）"
                  ariaLabel="综合模型的残差图"
                  height={260}
                />
                <div className="space-y-2">
                  <StatCard label="Durbin–Watson" value={fmt(diag.dw, 3)} tone={diag.dw < 1.5 || diag.dw > 2.5 ? "orange" : "green"} hint="≈ 2 表示误差独立" />
                  <StatCard label="Breusch–Pagan P 值" value={diag.bp ? fmtP(diag.bp.p) : "—"} tone={diag.bp && diag.bp.p < 0.05 ? "orange" : "green"} hint="< 0.05 提示异方差" />
                  <StatCard label="QQ 图相关系数" value={fmt(diag.qqCorrelation, 4)} hint="越接近 1，残差越接近正态" />
                </div>
              </div>
              <div className="mt-3 max-h-[260px] overflow-auto">
                <table className="w-full min-w-[560px] text-xs tabular-nums">
                  <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-2 py-1 text-left">天</th>
                      <th className="px-2 py-1">运行时间</th>
                      <th className="px-2 py-1">温度</th>
                      <th className="px-2 py-1">经验</th>
                      <th className="px-2 py-1">产量</th>
                      <th className="px-2 py-1">标准化残差</th>
                      <th className="px-2 py-1">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((r, i) => {
                      const k = rows.indexOf(r);
                      const isOut = k >= 0 && diag.outliers.includes(k);
                      const off = excluded.includes(i);
                      return (
                        <tr
                          key={i}
                          onClick={() => toggleRow(i)}
                          className={`cursor-pointer border-t border-[#F1F5F9] text-center hover:bg-[#EFF6FF] ${off ? "text-[#94A3B8] line-through" : isOut ? "bg-[#FEF2F2]" : ""}`}
                        >
                          <td className="px-2 py-1 text-left">{i + 1}</td>
                          <td className="px-2 py-1">{r[0]}</td>
                          <td className="px-2 py-1">{r[1]}</td>
                          <td className="px-2 py-1">{r[2]}</td>
                          <td className="px-2 py-1">{r[3]}</td>
                          <td className={`px-2 py-1 ${isOut ? "font-semibold text-[#DC2626]" : ""}`}>{k >= 0 ? fmt(diag.standardized[k], 2) : "—"}</td>
                          <td className="px-2 py-1">{off ? "已排除" : isOut ? "需核实" : "正常"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs leading-6 text-[#64748B]">不要因为“不好看”就删数据：先核实是否记录错误或设备故障；排除后要在报告中说明理由，并比较排除前后的结论是否稳定。</p>
            </Panel>
          ) : null}

          {holdout ? (
            <Panel title="第 5 步：留出法验证（模型没见过的数据上表现如何？）">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#64748B]">测试集比例</span>
                {[0.2, 0.25, 0.3].map((r) => (
                  <Chip key={r} active={testRatio === r} onClick={() => setTestRatio(r)}>
                    {r * 100}%
                  </Chip>
                ))}
                <ActionButton onClick={() => setSplitSeed(randomSeed())}>
                  <Split className="h-4 w-4" />
                  重新随机划分
                </ActionButton>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="训练集 / 测试集" value={`${holdout.nTrain} / ${holdout.nTest} 天`} />
                <StatCard label="训练集 RMSE" value={fmt(holdout.trainRmse, 3)} />
                <StatCard label="测试集 RMSE" value={fmt(holdout.testRmse, 3)} tone={holdout.testRmse > holdout.trainRmse * 1.5 ? "orange" : "blue"} />
                <StatCard label="测试集 MAE" value={fmt(holdout.testMae, 3)} />
              </div>
              <p className="mt-2 text-xs leading-6 text-[#64748B]">
                测试误差通常大于训练误差；如果大很多，说明模型“记住”了训练数据的噪声（过拟合）。样本只有 20 天时，一次划分的结果波动很大——多点几次「重新随机划分」，这就是为什么还要看留一交叉验证。
              </p>
            </Panel>
          ) : null}

          {prediction ? (
            <Panel title="第 6 步：预测">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[260px_minmax(0,1fr)]">
                <div className="space-y-2">
                  {VARS.map((v, j) => (
                    <LabeledNum
                      key={v.name}
                      label={`${v.name}${selected.includes(j) ? "" : "（未纳入模型）"}`}
                      unit={v.unit}
                      value={input[j]}
                      onCommit={(val) => setInput((p) => p.map((x, k) => (k === j ? val : x)) as [number, number, number])}
                      step={0.5}
                    />
                  ))}
                </div>
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <StatCard label="预测日产量" value={`${fmt(prediction.yHat, 1)} 件`} tone={outside.length ? "orange" : "blue"} />
                    <StatCard label="平均产量 95% 置信区间" value={`${fmt(prediction.ci[0], 1)} ～ ${fmt(prediction.ci[1], 1)}`} />
                    <StatCard label="单日产量 95% 预测区间" value={`${fmt(prediction.pi[0], 1)} ～ ${fmt(prediction.pi[1], 1)}`} />
                  </div>
                  {outside.length ? (
                    <Notice tone="orange">外推提醒：{outside.map((j) => `${VARS[j].name}（观测范围 ${describe[j].min}～${describe[j].max}）`).join("、")}超出了数据范围，预测可靠性下降。</Notice>
                  ) : (
                    <Notice tone="green">所有输入都在观测范围内。预测区间比置信区间宽，因为它还包含单日产量本身的随机波动。</Notice>
                  )}
                </div>
              </div>
            </Panel>
          ) : null}

          <Panel title="第 7 步：自动生成的分析报告">
            <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-7 text-[#334155]">
              {report.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
          </Panel>
        </>
      )}
    </div>
  );
}
