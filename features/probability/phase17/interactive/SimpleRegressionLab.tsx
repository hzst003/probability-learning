"use client";

import { useMemo, useRef, useState } from "react";
import { Plus, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, normal, randomSeed } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { Panel } from "../../phase16/components/LabParts";
import { NumInput } from "../components/NumInput";
import { RegressionScatter, type DataPoint } from "../components/RegressionScatter";
import { equationText, predictSimple, simpleRegression } from "../utils/regression";

export const PRODUCTION_DATA: [number, number][] = [
  [1, 105],
  [2, 118],
  [3, 130],
  [4, 142],
  [5, 155],
  [6, 169],
  [7, 180],
  [8, 195],
];

const toPoints = (rows: [number, number][]): DataPoint[] => rows.map(([x, y], i) => ({ id: i + 1, x, y }));
const round1 = (v: number) => Math.round(v * 10) / 10;

function simulate(): DataPoint[] {
  const rng = createRng(randomSeed());
  const n = 8 + Math.floor(rng() * 5);
  const base = 80 + rng() * 40;
  const slope = 8 + rng() * 10;
  const noise = 2 + rng() * 6;
  return Array.from({ length: n }, (_, i) => {
    const x = round1(0.5 + (i * 9.5) / (n - 1) + (rng() - 0.5) * 0.4);
    return { id: i + 1, x: Math.max(0, x), y: Math.max(0, Math.round(base + slope * x + normal(0, noise, rng))) };
  });
}

/** 第 86 课：生产产量预测器 */
export function SimpleRegressionLab() {
  const [points, setPoints] = useState<DataPoint[]>(() => toPoints(PRODUCTION_DATA));
  const [predX, setPredX] = useState(10);
  const [showResiduals, setShowResiduals] = useState(true);
  const [showFitted, setShowFitted] = useState(true);
  const nextId = useRef(100);

  const fit = useMemo(() => simpleRegression(points.map((p) => p.x), points.map((p) => p.y)), [points]);
  const pred = fit.ok ? predictSimple(fit, predX) : null;

  const move = (id: number, x: number, y: number) => setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, x, y } : p)));
  const update = (id: number, key: "x" | "y", v: number) => setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, [key]: v } : p)));
  const add = (x?: number, y?: number) => {
    nextId.current += 1;
    const last = points[points.length - 1];
    const px = x ?? (last ? round1(last.x + 1) : 1);
    const py = y ?? (fit.ok ? Math.round(fit.intercept + fit.slope * px) : last ? last.y : 100);
    setPoints((prev) => [...prev, { id: nextId.current, x: px, y: py }]);
  };
  const remove = (id: number) => setPoints((prev) => prev.filter((p) => p.id !== id));

  const curve = fit.ok ? (x: number) => fit.intercept + fit.slope * x : null;
  const equation = fit.ok ? equationText(fit.intercept, [{ coef: fit.slope, name: "x" }], 3) : "—";

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <ActionButton onClick={() => add()}>
          <Plus className="h-4 w-4" />
          添加数据点
        </ActionButton>
        <ActionButton onClick={() => setPoints(simulate())}>
          <Shuffle className="h-4 w-4" />
          一键生成模拟数据
        </ActionButton>
        <ActionButton onClick={() => setPoints(toPoints(PRODUCTION_DATA))}>
          <RotateCcw className="h-4 w-4" />
          恢复教材数据
        </ActionButton>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <Chip active={showResiduals} onClick={() => setShowResiduals((s) => !s)}>
            预测误差
          </Chip>
          <Chip active={showFitted} onClick={() => setShowFitted((s) => !s)}>
            预测值
          </Chip>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-1 text-sm font-semibold text-[#0F172A]">散点图（拖动蓝点修改数据，点击空白处添加点）</p>
          <RegressionScatter
            points={points}
            onMove={move}
            onAdd={add}
            curve={curve}
            curveLabel={fit.ok ? equation : undefined}
            showResiduals={showResiduals}
            showFitted={showFitted}
            prediction={pred ? { x: pred.x, y: pred.yHat, band: pred.pi, extrapolation: pred.extrapolation } : null}
            shadeOutside
            xLabel="生产时间 x（小时）"
            yLabel="产品数量 y（件）"
            ariaLabel="生产时间与产品数量散点图，可拖动数据点"
          />
          <p className="mt-1 text-xs leading-6 text-[#64748B]">
            蓝点：实际数据；橙线：最佳拟合直线；空心圆：每个点的预测值 ŷ；红色虚线：预测误差（残差）e = y − ŷ；紫色菱形：你要预测的生产时间（橙色菱形表示外推），竖条为 95% 预测区间；浅橙色区域：超出观测范围。
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="mb-2 text-sm font-semibold text-[#0F172A]">数据表（可直接修改）</p>
          <div className="max-h-[400px] overflow-y-auto">
            <table className="w-full text-xs tabular-nums">
              <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-1 py-1 text-left">#</th>
                  <th className="px-1 py-1">时间 x</th>
                  <th className="px-1 py-1">产量 y</th>
                  <th className="px-1 py-1 text-right">ŷ</th>
                  <th className="px-1 py-1 text-right">e</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {points.map((p, i) => (
                  <tr key={p.id} className="border-t border-[#F1F5F9]">
                    <td className="px-1 py-1 text-[#64748B]">{i + 1}</td>
                    <td className="w-16 px-1 py-1">
                      <NumInput value={p.x} onCommit={(v) => update(p.id, "x", v)} label={`第 ${i + 1} 个点的生产时间`} />
                    </td>
                    <td className="w-16 px-1 py-1">
                      <NumInput value={p.y} onCommit={(v) => update(p.id, "y", v)} label={`第 ${i + 1} 个点的产品数量`} step={1} />
                    </td>
                    <td className="px-1 py-1 text-right text-[#334155]">{fit.ok ? fmt(fit.fitted[i], 1) : "—"}</td>
                    <td className={`px-1 py-1 text-right ${fit.ok && fit.residuals[i] < 0 ? "text-[#DC2626]" : "text-[#166534]"}`}>{fit.ok ? fmt(fit.residuals[i], 2) : "—"}</td>
                    <td className="px-1 py-1">
                      <button type="button" onClick={() => remove(p.id)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label={`删除第 ${i + 1} 个点`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {!fit.ok ? (
        <Notice tone="red">{fit.message}</Notice>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="回归方程" value={<span className="text-base">{equation}</span>} tone="blue" />
            <StatCard label="斜率 b₁" value={fmt(fit.slope, 4)} hint={`生产时间每增加 1 小时，预测产量平均${fit.slope >= 0 ? "增加" : "减少"} ${fmt(Math.abs(fit.slope), 2)} 件`} />
            <StatCard label="截距 b₀" value={fmt(fit.intercept, 4)} hint="x = 0 时的预测值（不一定有实际意义）" />
            <StatCard label="决定系数 R²" value={fmt(fit.r2, 4)} tone="blue" hint={`产量波动中有 ${fmt(fit.r2 * 100, 1)}% 可由直线解释`} />
          </div>

          <Panel title="产量预测">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
              <label className="block text-sm text-[#334155]">
                <span className="text-xs text-[#64748B]">输入生产时间（小时）</span>
                <div className="mt-1">
                  <NumInput value={predX} onCommit={setPredX} label="预测用的生产时间" step={0.5} min={0} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[4.5, 8, 10, 24].map((v) => (
                    <Chip key={v} active={predX === v} onClick={() => setPredX(v)}>
                      {v} 小时
                    </Chip>
                  ))}
                </div>
              </label>
              {pred ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <StatCard label="输入时间" value={`${fmt(pred.x, 1)} 小时`} />
                  <StatCard label="预测产量 ŷ" value={`${fmt(pred.yHat, 1)} 件`} tone={pred.extrapolation ? "orange" : "blue"} hint={`= ${fmt(fit.intercept, 3)} + ${fmt(fit.slope, 3)} × ${fmt(pred.x, 1)}`} />
                  <StatCard label="95% 预测区间" value={pred.pi ? `${fmt(pred.pi[0], 1)} ～ ${fmt(pred.pi[1], 1)}` : "需要 n ≥ 3"} hint="单次实际产量大概率落在此范围" />
                  <StatCard label="回归方程" value={<span className="text-sm">{equation}</span>} />
                  <StatCard label="R²" value={fmt(fit.r2, 4)} />
                  <StatCard label="样本数量 n" value={fit.n} hint={`观测范围 ${fmt(fit.xMin, 1)} ～ ${fmt(fit.xMax, 1)} 小时`} />
                </div>
              ) : null}
            </div>
            {pred ? (
              pred.extrapolation ? (
                <div className="mt-3">
                  <Notice tone={pred.distance > 0.5 ? "red" : "orange"}>
                    <span className="font-semibold">外推提醒：</span>
                    {pred.x} 小时超出了观测数据范围（{fmt(fit.xMin, 1)} ～ {fmt(fit.xMax, 1)} 小时），超出 {fmt(pred.distance * 100, 0)}% 的观测范围长度。
                    模型只在观测范围内验证过“直线关系”，范围外机器可能需要停机保养、工人换班、原料不足，产量未必继续按直线增长，预测可靠性会下降。
                    {pred.distance > 0.5 ? " 距离已经很远，这个预测仅供参考，不宜用于决策。" : ""}
                  </Notice>
                </div>
              ) : (
                <div className="mt-3">
                  <Notice tone="green">输入时间在观测范围内（内插），预测相对可靠。预测区间越窄，说明数据点越贴近直线。</Notice>
                </div>
              )
            ) : null}
          </Panel>

          <Panel title="计算过程（随数据实时更新）">
            <div className="grid gap-2 text-sm tabular-nums text-[#334155] sm:grid-cols-2">
              <p>x̄ = Σx / n = {fmt(fit.meanX, 4)}</p>
              <p>ȳ = Σy / n = {fmt(fit.meanY, 4)}</p>
              <p>Sxx = Σ(x − x̄)² = {fmt(fit.sxx, 4)}</p>
              <p>Sxy = Σ(x − x̄)(y − ȳ) = {fmt(fit.sxy, 4)}</p>
              <p>
                b₁ = Sxy / Sxx = <span className="font-semibold text-[#1D4ED8]">{fmt(fit.slope, 4)}</span>
              </p>
              <p>
                b₀ = ȳ − b₁x̄ = <span className="font-semibold text-[#1D4ED8]">{fmt(fit.intercept, 4)}</span>
              </p>
              <p>SSE = Σ(y − ŷ)² = {fmt(fit.sse, 4)}</p>
              <p>SST = Σ(y − ȳ)² = {fmt(fit.sst, 4)}</p>
              <p>
                R² = 1 − SSE / SST = <span className="font-semibold text-[#1D4ED8]">{fmt(fit.r2, 4)}</span>
              </p>
              <p>残差标准误 s = √(SSE / (n − 2)) = {fmt(fit.s, 4)} 件</p>
            </div>
          </Panel>
          {fit.n < 5 ? <Notice tone="orange">只有 {fit.n} 个数据点：直线很容易被单个点“拉走”，R² 也容易虚高。试着拖动一个点，看看直线变化多大。</Notice> : null}
        </>
      )}
    </div>
  );
}
