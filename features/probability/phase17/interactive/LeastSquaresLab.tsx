"use client";

import { useMemo, useRef, useState } from "react";
import { Dices, Plus, RotateCcw, Shuffle, Sparkles, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, normal, randomSeed } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { Panel, StepList } from "../../phase16/components/LabParts";
import { texNum } from "../../phase16/utils/statistical-distributions";
import { MiniPlot } from "../components/MiniPlot";
import { NumInput } from "../components/NumInput";
import { RegressionScatter, type DataPoint } from "../components/RegressionScatter";
import { simpleRegression, sseForLine } from "../utils/regression";

const DEFAULT: DataPoint[] = [
  { id: 1, x: 1, y: 3 },
  { id: 2, x: 2, y: 5 },
  { id: 3, x: 3, y: 8 },
];
const START = { b0: 1, b1: 2 };

function simulate(): DataPoint[] {
  const rng = createRng(randomSeed());
  const n = 6 + Math.floor(rng() * 4);
  const a = rng() * 4;
  const b = 0.8 + rng() * 2;
  return Array.from({ length: n }, (_, i) => ({ id: i + 1, x: i + 1, y: Math.round((a + b * (i + 1) + normal(0, 1, rng)) * 10) / 10 }));
}

interface Challenge {
  tried: number;
  best: number;
  bestLine: [number, number];
  ls: number;
}

/** 第 87 课：最佳拟合直线实验室 */
export function LeastSquaresLab() {
  const [points, setPoints] = useState<DataPoint[]>(DEFAULT);
  const [mode, setMode] = useState<"manual" | "auto">("manual");
  const [line, setLine] = useState(START);
  const [showSquares, setShowSquares] = useState(true);
  const [showLs, setShowLs] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const nextId = useRef(100);

  const { xs, ys } = useMemo(() => ({ xs: points.map((p) => p.x), ys: points.map((p) => p.y) }), [points]);
  const fit = useMemo(() => simpleRegression(xs, ys), [xs, ys]);
  // 自动模式：直线始终跟随最小二乘解；手动模式：使用滑块的值
  const b0 = mode === "auto" && fit.ok ? fit.intercept : line.b0;
  const b1 = mode === "auto" && fit.ok ? fit.slope : line.b1;
  const sseManual = sseForLine(xs, ys, b0, b1);
  const sseLs = fit.ok ? fit.sse : Number.NaN;
  const sst = fit.ok ? fit.sst : Number.NaN;

  const { slopeRange, interceptRange } = useMemo(() => {
    if (!fit.ok) return { slopeRange: [-5, 5] as [number, number], interceptRange: [-10, 10] as [number, number] };
    const ds = Math.max(3, Math.abs(fit.slope) * 1.5);
    const ySpan = Math.max(...ys) - Math.min(...ys);
    const di = Math.max(5, ySpan);
    return {
      slopeRange: [Math.floor(fit.slope - ds), Math.ceil(fit.slope + ds)] as [number, number],
      interceptRange: [Math.floor(fit.intercept - di), Math.ceil(fit.intercept + di)] as [number, number],
    };
  }, [fit, ys]);

  const setManual = (patch: Partial<typeof line>) => {
    setLine({ b0, b1, ...patch });
    setMode("manual");
  };
  const autoFit = () => {
    if (!fit.ok) return;
    setLine({ b0: fit.intercept, b1: fit.slope });
    setMode("auto");
  };
  const move = (id: number, x: number, y: number) => {
    setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, x, y } : p)));
    setChallenge(null);
  };
  const add = (x?: number, y?: number) => {
    nextId.current += 1;
    const last = points[points.length - 1];
    const px = x ?? (last ? last.x + 1 : 1);
    const py = y ?? Math.round((b0 + b1 * px) * 10) / 10;
    setPoints((prev) => [...prev, { id: nextId.current, x: px, y: py }]);
    setChallenge(null);
  };
  const remove = (id: number) => {
    setPoints((prev) => prev.filter((p) => p.id !== id));
    setChallenge(null);
  };

  const runChallenge = () => {
    if (!fit.ok) return;
    const rng = createRng(randomSeed());
    let best = Infinity;
    let bestLine: [number, number] = [0, 0];
    const tried = 2000;
    for (let k = 0; k < tried; k += 1) {
      const c0 = interceptRange[0] + rng() * (interceptRange[1] - interceptRange[0]);
      const c1 = slopeRange[0] + rng() * (slopeRange[1] - slopeRange[0]);
      const s = sseForLine(xs, ys, c0, c1);
      if (s < best) {
        best = s;
        bestLine = [c0, c1];
      }
    }
    setChallenge({ tried, best, bestLine, ls: fit.sse });
  };

  const slopeCurve = useMemo(() => {
    const [lo, hi] = slopeRange;
    return Array.from({ length: 81 }, (_, i) => {
      const s = lo + ((hi - lo) * i) / 80;
      return { x: s, y: sseForLine(xs, ys, b0, s) };
    });
  }, [xs, ys, b0, slopeRange]);
  const interceptCurve = useMemo(() => {
    const [lo, hi] = interceptRange;
    return Array.from({ length: 81 }, (_, i) => {
      const c = lo + ((hi - lo) * i) / 80;
      return { x: c, y: sseForLine(xs, ys, c, b1) };
    });
  }, [xs, ys, b1, interceptRange]);

  const steps = fit.ok
    ? [
        { title: "x 平均值", tex: `\\bar x=\\dfrac{${xs.map((v) => texNum(v, 2)).join("+")}}{${fit.n}}=${texNum(fit.meanX)}` },
        { title: "y 平均值", tex: `\\bar y=\\dfrac{${ys.map((v) => texNum(v, 2)).join("+")}}{${fit.n}}=${texNum(fit.meanY)}` },
        { title: "x 与均值的差", tex: `x_i-\\bar x:\\ ${xs.map((v) => texNum(v - fit.meanX)).join(",\\ ")}` },
        { title: "y 与均值的差", tex: `y_i-\\bar y:\\ ${ys.map((v) => texNum(v - fit.meanY)).join(",\\ ")}` },
        { title: "交叉乘积", tex: `S_{xy}=${xs.map((v, i) => `(${texNum(v - fit.meanX)})(${texNum(ys[i] - fit.meanY)})`).slice(0, 6).join("+")}${fit.n > 6 ? "+\\cdots" : ""}=${texNum(fit.sxy)}` },
        { title: "平方差", tex: `S_{xx}=${xs.map((v) => `(${texNum(v - fit.meanX)})^2`).slice(0, 6).join("+")}${fit.n > 6 ? "+\\cdots" : ""}=${texNum(fit.sxx)}` },
        { title: "斜率", tex: `b_1=\\dfrac{S_{xy}}{S_{xx}}=\\dfrac{${texNum(fit.sxy)}}{${texNum(fit.sxx)}}=${texNum(fit.slope)}` },
        { title: "截距", tex: `b_0=\\bar y-b_1\\bar x=${texNum(fit.meanY)}-${texNum(fit.slope)}\\times${texNum(fit.meanX)}=${texNum(fit.intercept)}` },
        { title: "最佳拟合直线", tex: `\\hat y=${texNum(fit.intercept)}${fit.slope < 0 ? "-" : "+"}${texNum(Math.abs(fit.slope))}x` },
        { title: "残差平方和", tex: `\\mathrm{SSE}=${fit.residuals.slice(0, 6).map((e) => `(${texNum(e)})^2`).join("+")}${fit.n > 6 ? "+\\cdots" : ""}=${texNum(fit.sse)}` },
      ]
    : [];

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <span className="text-xs font-medium text-[#64748B]">模式</span>
        <Chip active={mode === "manual"} onClick={() => setMode("manual")}>
          A：手动调整直线
        </Chip>
        <ActionButton variant={mode === "auto" ? "primary" : "ghost"} onClick={autoFit} disabled={!fit.ok}>
          <Sparkles className="h-4 w-4" />
          B：自动拟合（最小二乘）
        </ActionButton>
        <span className="mx-1 hidden h-6 w-px bg-[#E2E8F0] sm:block" />
        <ActionButton onClick={() => add()}>
          <Plus className="h-4 w-4" />
          添加点
        </ActionButton>
        <ActionButton
          onClick={() => {
            setPoints(simulate());
            setChallenge(null);
          }}
        >
          <Shuffle className="h-4 w-4" />
          随机数据
        </ActionButton>
        <ActionButton
          onClick={() => {
            setPoints(DEFAULT);
            setLine(START);
            setMode("manual");
            setChallenge(null);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          恢复 (1,3)(2,5)(3,8)
        </ActionButton>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#0F172A]">拖动数据点，或点击空白处添加点</p>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={showSquares} onClick={() => setShowSquares((s) => !s)}>
                显示残差平方
              </Chip>
              <Chip active={showLs} onClick={() => setShowLs((s) => !s)}>
                对照最小二乘线
              </Chip>
            </div>
          </div>
          <RegressionScatter
            points={points}
            onMove={move}
            onAdd={add}
            curve={(x) => b0 + b1 * x}
            curveColor={mode === "auto" ? "#16A34A" : "#F97316"}
            curveLabel={`ŷ = ${fmt(b0, 3)} ${b1 < 0 ? "−" : "+"} ${fmt(Math.abs(b1), 3)}x`}
            ghostCurve={showLs && mode === "manual" && fit.ok ? (x) => fit.intercept + fit.slope * x : null}
            ghostLabel={fit.ok ? `最小二乘：ŷ = ${fmt(fit.intercept, 3)} + ${fmt(fit.slope, 3)}x` : undefined}
            showResiduals
            showFitted
            showSquares={showSquares}
            xLabel="x"
            yLabel="y"
            ariaLabel="最小二乘拟合实验散点图"
          />
          <p className="mt-1 text-xs leading-6 text-[#64748B]">
            红色虚线：垂直残差 eᵢ = yᵢ − ŷᵢ；空心圆：预测点；浅红色正方形：面积代表 eᵢ²（只示意大小）。所有正方形面积之和就是 SSE。
          </p>
        </div>

        <div className="space-y-3">
          <Panel title="调整直线 ŷ = b₀ + b₁x">
            <label className="block text-sm text-[#334155]">
              <span className="flex justify-between text-xs text-[#64748B]">
                <span>斜率 b₁</span>
                <span className="font-semibold tabular-nums text-[#0F172A]">{fmt(b1, 3)}</span>
              </span>
              <input
                type="range"
                min={slopeRange[0]}
                max={slopeRange[1]}
                step={0.01}
                value={Math.min(slopeRange[1], Math.max(slopeRange[0], b1))}
                onChange={(e) => setManual({ b1: Number(e.target.value) })}
                className="mt-1 w-full accent-[#2563EB]"
                aria-label="斜率"
              />
            </label>
            <label className="mt-3 block text-sm text-[#334155]">
              <span className="flex justify-between text-xs text-[#64748B]">
                <span>截距 b₀</span>
                <span className="font-semibold tabular-nums text-[#0F172A]">{fmt(b0, 3)}</span>
              </span>
              <input
                type="range"
                min={interceptRange[0]}
                max={interceptRange[1]}
                step={0.01}
                value={Math.min(interceptRange[1], Math.max(interceptRange[0], b0))}
                onChange={(e) => setManual({ b0: Number(e.target.value) })}
                className="mt-1 w-full accent-[#2563EB]"
                aria-label="截距"
              />
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="text-xs text-[#64748B]">
                b₁ 精确输入
                <NumInput value={Math.round(b1 * 1000) / 1000} onCommit={(v) => setManual({ b1: v })} label="斜率精确输入" step={0.01} />
              </label>
              <label className="text-xs text-[#64748B]">
                b₀ 精确输入
                <NumInput value={Math.round(b0 * 1000) / 1000} onCommit={(v) => setManual({ b0: v })} label="截距精确输入" step={0.01} />
              </label>
            </div>
          </Panel>
          <div className="grid grid-cols-2 gap-2">
            <StatCard label={mode === "auto" ? "当前（自动）SSE" : "手动直线 SSE"} value={fmt(sseManual, 4)} tone={mode === "auto" ? "green" : "orange"} />
            <StatCard label="最小二乘 SSE" value={fmt(sseLs, 4)} tone="green" />
          </div>
          {fit.ok ? (
            <Notice tone={sseManual - sseLs < 1e-9 * Math.max(1, sseLs) ? "green" : "orange"}>
              {sseManual - sseLs < 1e-9 * Math.max(1, sseLs)
                ? "当前直线就是最小二乘直线：SSE 已经最小。"
                : `当前直线比最小二乘直线多出 ${fmt(sseManual - sseLs, 4)} 的残差平方和（多 ${fmt(((sseManual - sseLs) / Math.max(sseLs, 1e-12)) * 100, 1)}%）。`}
            </Notice>
          ) : null}
        </div>
      </div>

      {!fit.ok ? (
        <Notice tone="red">{fit.message}</Notice>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="手动调整的 SSE" value={fmt(sseManual, 4)} tone="orange" />
            <StatCard label="自动拟合的 SSE" value={fmt(sseLs, 4)} tone="green" />
            <StatCard label="最终斜率 b₁" value={fmt(fit.slope, 4)} tone="blue" />
            <StatCard label="最终截距 b₀" value={fmt(fit.intercept, 4)} tone="blue" />
            <StatCard label="R²（最小二乘）" value={fmt(fit.r2, 4)} hint={`当前直线 R² = 1 − SSE/SST = ${fmt(1 - sseManual / sst, 4)}`} />
          </div>

          <Panel title="每个点的残差（当前直线）">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm tabular-nums">
                <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-2 py-1 text-left">#</th>
                    <th className="px-2 py-1">x</th>
                    <th className="px-2 py-1">实际值 y</th>
                    <th className="px-2 py-1">预测值 ŷ</th>
                    <th className="px-2 py-1">残差 e = y − ŷ</th>
                    <th className="px-2 py-1">e²</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {points.map((p, i) => {
                    const yh = b0 + b1 * p.x;
                    const e = p.y - yh;
                    return (
                      <tr key={p.id} className="border-t border-[#F1F5F9] text-center">
                        <td className="px-2 py-1 text-left text-[#64748B]">{i + 1}</td>
                        <td className="px-2 py-1">{fmt(p.x, 2)}</td>
                        <td className="px-2 py-1">{fmt(p.y, 2)}</td>
                        <td className="px-2 py-1">{fmt(yh, 3)}</td>
                        <td className={`px-2 py-1 ${e < 0 ? "text-[#DC2626]" : "text-[#166534]"}`}>{fmt(e, 3)}</td>
                        <td className="px-2 py-1">{fmt(e * e, 4)}</td>
                        <td className="px-2 py-1">
                          <button type="button" onClick={() => remove(p.id)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label={`删除第 ${i + 1} 个点`}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 border-[#CBD5E1] bg-[#F8FAFC] text-center font-semibold">
                    <td className="px-2 py-1 text-left" colSpan={4}>
                      合计
                    </td>
                    <td className="px-2 py-1">Σe = {fmt(points.reduce((s, p) => s + p.y - b0 - b1 * p.x, 0), 3)}</td>
                    <td className="px-2 py-1">SSE = {fmt(sseManual, 4)}</td>
                    <td />
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-[#64748B]">最小二乘直线的残差之和一定为 0；但残差之和为 0 的直线有无数条（所有穿过 (x̄, ȳ) 的直线），所以只看 Σe 无法选出最好的直线。</p>
          </Panel>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="固定截距 b₀，SSE 随斜率 b₁ 变化">
              <MiniPlot
                curves={[{ pts: slopeCurve, color: "#2563EB" }]}
                points={[{ x: b1, y: sseManual, color: "#F97316", r: 6 }]}
                vLines={[{ x: b1, color: "#F97316", dash: "4 3" }]}
                xLabel="斜率 b₁"
                yLabel="SSE"
                ariaLabel="SSE 关于斜率的抛物线"
                height={230}
                yDomain={[0, Math.max(...slopeCurve.map((p) => p.y)) * 1.05]}
              />
            </Panel>
            <Panel title="固定斜率 b₁，SSE 随截距 b₀ 变化">
              <MiniPlot
                curves={[{ pts: interceptCurve, color: "#2563EB" }]}
                points={[{ x: b0, y: sseManual, color: "#F97316", r: 6 }]}
                vLines={[{ x: b0, color: "#F97316", dash: "4 3" }]}
                xLabel="截距 b₀"
                yLabel="SSE"
                ariaLabel="SSE 关于截距的抛物线"
                height={230}
                yDomain={[0, Math.max(...interceptCurve.map((p) => p.y)) * 1.05]}
              />
            </Panel>
          </div>
          <p className="text-xs leading-6 text-[#64748B]">
            SSE 是 b₀、b₁ 的二次函数，图像是开口向上的抛物线；两条抛物线同时到达最低点的位置，就是最小二乘解。拖动滑块时，橙点沿抛物线移动。
          </p>

          <Panel title="挑战：随机尝试 2000 条候选直线，能否打败最小二乘？">
            <div className="flex flex-wrap items-center gap-3">
              <ActionButton onClick={runChallenge} variant="primary">
                <Dices className="h-4 w-4" />
                随机尝试 2000 条直线
              </ActionButton>
              {challenge ? (
                <p className="text-sm text-[#334155]">
                  最好的候选直线 ŷ = {fmt(challenge.bestLine[0], 3)} + {fmt(challenge.bestLine[1], 3)}x，SSE = <span className="font-semibold">{fmt(challenge.best, 4)}</span>；最小二乘 SSE ={" "}
                  <span className="font-semibold text-[#166534]">{fmt(challenge.ls, 4)}</span>。
                  {challenge.best >= challenge.ls - 1e-9 ? " ✔ 没有任何一条候选直线的 SSE 低于最小二乘直线。" : " （数值误差）"}
                </p>
              ) : (
                <p className="text-sm text-[#64748B]">在当前滑块范围内随机生成斜率和截距，统计所有候选直线中 SSE 最小的那一条。</p>
              )}
            </div>
          </Panel>

          <Panel title="逐步计算最小二乘解（当前数据，十个步骤）">
            <StepList steps={steps} />
          </Panel>
        </>
      )}
    </div>
  );
}
