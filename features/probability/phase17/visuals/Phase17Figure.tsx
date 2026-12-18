"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ComposedChart, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RichText } from "../../phase02/components/RichText";
import { createRng, normal } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { KindBadge } from "../../phase16/components/LabParts";
import { MiniPlot, r2 } from "../components/MiniPlot";
import { generate, RESIDUAL_TEXTBOOK } from "../interactive/ResidualLab";
import { SALES_DATA } from "../interactive/MultipleRegressionLab";
import { WORKSHOP_DATA } from "../interactive/ModelWorkflowLab";
import { PRODUCTION_DATA } from "../interactive/SimpleRegressionLab";
import type { Phase17Figure as Phase17FigureData } from "../types";
import { diagnose, ols, polynomialColumns, predictSimple, simpleRegression, sseForLine } from "../utils/regression";

interface Phase17FigureProps {
  figure: Phase17FigureData;
  index: number;
}

const AXIS_TICK = { fontSize: 10, fill: "#64748B" };

/* ------------------------------ 第 86 课 ------------------------------ */

function FitAndResiduals() {
  const fit = simpleRegression(
    PRODUCTION_DATA.map((d) => d[0]),
    PRODUCTION_DATA.map((d) => d[1]),
  );
  if (!fit.ok) return null;
  const bars = PRODUCTION_DATA.map(([x], i) => ({ x: `${x} 小时`, e: Math.round(fit.residuals[i] * 1000) / 1000 }));
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <MiniPlot
        points={[
          ...PRODUCTION_DATA.map(([x, y]) => ({ x, y })),
          ...PRODUCTION_DATA.map(([x], i) => ({ x, y: fit.fitted[i], hollow: true, color: "#F97316", r: 3.5 })),
        ]}
        curves={[{ f: (x) => fit.intercept + fit.slope * x, color: "#F97316" }]}
        xDomain={[0, 9]}
        yDomain={[90, 210]}
        xLabel="生产时间（小时）"
        yLabel="产品数量（件）"
        ariaLabel="教材数据与最佳拟合直线"
        height={260}
      />
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bars} margin={{ top: 16, right: 8, left: -12, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="x" tick={AXIS_TICK} />
            <YAxis tick={AXIS_TICK} domain={[-1.5, 1.5]} />
            <Tooltip formatter={(v) => `${fmt(Number(v), 3)} 件`} />
            <ReferenceLine y={0} stroke="#334155" />
            <Bar dataKey="e" name="残差 y − ŷ" fill="#2563EB" isAnimationActive={false}>
              <LabelList dataKey="e" position="top" formatter={(v) => fmt(Number(v), 2)} fontSize={10} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-[#475569] md:col-span-2">
        ŷ = {fmt(fit.intercept, 3)} + {fmt(fit.slope, 3)}x，R² = {fmt(fit.r2, 4)}，SSE = {fmt(fit.sse, 3)}。右图：8 个残差有正有负，之和 = {fmt(fit.residuals.reduce((a, b) => a + b, 0), 6)}。
      </p>
    </div>
  );
}

function ExtrapolationRisk() {
  const fit = simpleRegression(
    PRODUCTION_DATA.map((d) => d[0]),
    PRODUCTION_DATA.map((d) => d[1]),
  );
  if (!fit.ok) return null;
  const truth = (x: number) => 92 + 13.6 * x - 0.09 * x * x;
  const p20 = predictSimple(fit, 20);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
        <KindBadge kind="theory" /> 蓝色带：由数据计算的 95% 预测区间；灰色虚线：假设的“真实产能曲线”（演示用，连续运行后机器效率逐渐下降）。
      </div>
      <MiniPlot
        points={PRODUCTION_DATA.map(([x, y]) => ({ x, y }))}
        curves={[
          { f: (x) => fit.intercept + fit.slope * x, color: "#F97316" },
          { f: truth, color: "#64748B", dash: "6 4" },
        ]}
        bands={[
          {
            lower: (x) => predictSimple(fit, x).pi?.[0] ?? Number.NaN,
            upper: (x) => predictSimple(fit, x).pi?.[1] ?? Number.NaN,
            color: "#2563EB",
          },
        ]}
        shades={[{ x0: 8, x1: 21, color: "#FFEDD5", label: "外推区域（无观测数据）" }]}
        xDomain={[0, 21]}
        yDomain={[80, 380]}
        xLabel="生产时间（小时）"
        yLabel="产品数量（件）"
        ariaLabel="外推风险示意"
        height={280}
      />
      <p className="text-xs text-[#475569]">
        x = 20 小时：直线预测 {fmt(p20.yHat, 1)} 件，95% 预测区间 [{fmt(p20.pi?.[0] ?? Number.NaN, 1)}, {fmt(p20.pi?.[1] ?? Number.NaN, 1)}]；而假设的真实产量为 {fmt(truth(20), 1)} 件，落在区间之外。
        预测区间只考虑了“直线关系成立”时的随机误差，无法覆盖“关系本身改变”的风险。
      </p>
    </div>
  );
}

/* ------------------------------ 第 87 课 ------------------------------ */

const THREE_X = [1, 2, 3];
const THREE_Y = [3, 5, 8];

function SseHeatmap() {
  const cells = useMemo(() => {
    const G = 48;
    const b0s = [-3, 4];
    const b1s = [0.5, 4.5];
    const out: { i: number; j: number; v: number }[] = [];
    for (let i = 0; i < G; i += 1) {
      for (let j = 0; j < G; j += 1) {
        const b0 = b0s[0] + ((b0s[1] - b0s[0]) * (i + 0.5)) / G;
        const b1 = b1s[1] - ((b1s[1] - b1s[0]) * (j + 0.5)) / G;
        out.push({ i, j, v: sseForLine(THREE_X, THREE_Y, b0, b1) });
      }
    }
    return { out, G, b0s, b1s };
  }, []);
  const fit = simpleRegression(THREE_X, THREE_Y);
  if (!fit.ok) return null;
  const W = 520;
  const H = 320;
  const P = { l: 50, r: 70, t: 12, b: 40 };
  const cw = (W - P.l - P.r) / cells.G;
  const ch = (H - P.t - P.b) / cells.G;
  const sx = (b0: number) => r2(P.l + ((b0 - cells.b0s[0]) / (cells.b0s[1] - cells.b0s[0])) * (W - P.l - P.r));
  const sy = (b1: number) => r2(P.t + ((cells.b1s[1] - b1) / (cells.b1s[1] - cells.b1s[0])) * (H - P.t - P.b));
  const vmax = Math.log10(Math.max(...cells.out.map((c) => c.v)));
  const vmin = Math.log10(fit.sse);
  const color = (v: number) => {
    const t = Math.min(1, Math.max(0, (Math.log10(v) - vmin) / (vmax - vmin)));
    const l = Math.round(28 + t * 66);
    return `hsl(217, 85%, ${l}%)`;
  };
  const candidates = [
    { b0: 1, b1: 2, label: "ŷ = 1 + 2x" },
    { b0: 0, b1: 2.5, label: "ŷ = 2.5x" },
    { b0: -2, b1: 3.667, label: "ŷ = −2 + 3.667x" },
  ];
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="不同截距和斜率组合下的残差平方和热力图">
        {cells.out.map((c) => (
          <rect key={`${c.i}-${c.j}`} x={r2(P.l + c.i * cw)} y={r2(P.t + c.j * ch)} width={r2(cw + 0.4)} height={r2(ch + 0.4)} fill={color(c.v)} />
        ))}
        {[-3, -2, -1, 0, 1, 2, 3, 4].map((t) => (
          <text key={`bx${t}`} x={sx(t)} y={H - P.b + 14} textAnchor="middle" fontSize={10} fill="#64748B">
            {t}
          </text>
        ))}
        {[1, 2, 3, 4].map((t) => (
          <text key={`by${t}`} x={P.l - 6} y={sy(t) + 3} textAnchor="end" fontSize={10} fill="#64748B">
            {t}
          </text>
        ))}
        <text x={(W - P.r + P.l) / 2} y={H - 6} textAnchor="middle" fontSize={11} fill="#334155">
          截距 b₀
        </text>
        <text x={12} y={(H - P.b) / 2} textAnchor="middle" fontSize={11} fill="#334155" transform={`rotate(-90 12 ${(H - P.b) / 2})`}>
          斜率 b₁
        </text>
        {candidates.map((c) => (
          <g key={c.label}>
            <circle cx={sx(c.b0)} cy={sy(c.b1)} r={5} fill="#FFFFFF" stroke="#F97316" strokeWidth={2} />
            <text x={sx(c.b0) + 8} y={sy(c.b1) + 4} fontSize={10} fill="#FFFFFF" stroke="#0F172A" strokeWidth={0.3}>
              {c.label}：SSE = {fmt(sseForLine(THREE_X, THREE_Y, c.b0, c.b1), 3)}
            </text>
          </g>
        ))}
        <circle cx={sx(fit.intercept)} cy={sy(fit.slope)} r={6} fill="#16A34A" stroke="#FFFFFF" strokeWidth={2} />
        <text x={sx(fit.intercept) + 9} y={sy(fit.slope) - 6} fontSize={11} fontWeight={700} fill="#FFFFFF" stroke="#14532D" strokeWidth={0.4}>
          最小值 SSE = {fmt(fit.sse, 4)}
        </text>
        {Array.from({ length: 6 }, (_, k) => {
          const t = k / 5;
          const v = 10 ** (vmin + t * (vmax - vmin));
          return (
            <g key={`lg${k}`}>
              <rect x={W - P.r + 14} y={r2(P.t + t * (H - P.t - P.b - 20))} width={14} height={r2((H - P.t - P.b - 20) / 5)} fill={color(v)} />
              <text x={W - P.r + 32} y={r2(P.t + t * (H - P.t - P.b - 20) + 10)} fontSize={9} fill="#64748B">
                {fmt(v, v < 1 ? 2 : 0)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-[#475569]">
        每个小方格是一条候选直线（b₀, b₁），颜色表示它的 SSE（对数刻度，越深越小）。SSE 的等高线是一组椭圆，唯一的最低点就是最小二乘解 b₀ = {fmt(fit.intercept, 4)}，b₁ = {fmt(fit.slope, 4)}。
      </p>
    </div>
  );
}

function WhySquare() {
  const data = useMemo(() => {
    const mx = 2;
    const my = 16 / 3;
    return Array.from({ length: 17 }, (_, k) => {
      const b1 = 0.5 + k * 0.25;
      const b0 = my - b1 * mx;
      const res = THREE_X.map((x, i) => THREE_Y[i] - b0 - b1 * x);
      return {
        b1,
        sum: Math.round(res.reduce((a, b) => a + b, 0) * 1e9) / 1e9,
        abs: res.reduce((a, b) => a + Math.abs(b), 0),
        sse: res.reduce((a, b) => a + b * b, 0),
      };
    });
  }, []);
  return (
    <div className="h-[270px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="b1" type="number" domain={[0.5, 4.5]} tick={AXIS_TICK} label={{ value: "斜率 b₁（直线都穿过 (x̄, ȳ)）", position: "insideBottom", offset: -4, fontSize: 11 }} />
          <YAxis tick={AXIS_TICK} />
          <Tooltip formatter={(v) => fmt(Number(v), 4)} labelFormatter={(l) => `b₁ = ${l}`} />
          <Legend verticalAlign="top" height={28} />
          <ReferenceLine x={2.5} stroke="#16A34A" strokeDasharray="4 4" label={{ value: "b₁ = 2.5", fill: "#16A34A", fontSize: 11, position: "insideTopRight" }} />
          <Line dataKey="sum" name="Σe（残差直接相加）" stroke="#94A3B8" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="abs" name="Σ|e|" stroke="#F97316" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="sse" name="SSE = Σe²" stroke="#2563EB" strokeWidth={2.5} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------ 第 88 课 ------------------------------ */

function SimpleVsMultiple() {
  const data = useMemo(() => {
    const ad = SALES_DATA.map((r) => r[0]);
    const price = SALES_DATA.map((r) => r[1]);
    const staff = SALES_DATA.map((r) => r[2]);
    const y = SALES_DATA.map((r) => r[3]);
    const specs: [string, number[][], string[]][] = [
      ["只用价格", [price], ["价格"]],
      ["只用广告", [ad], ["广告"]],
      ["只用人员", [staff], ["人员"]],
      ["广告 + 价格", [ad, price], ["广告", "价格"]],
      ["三个变量（人员被剔除）", [ad, price, staff], ["广告", "价格", "人员"]],
    ];
    return specs.map(([name, cols, names]) => {
      const f = ols(cols, y, names);
      return f.ok ? { name, r2: f.r2, adj: f.adjR2, rmse: f.rmse } : { name, r2: 0, adj: 0, rmse: 0 };
    });
  }, []);
  return (
    <div className="h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 12, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#334155" }} interval={0} />
          <YAxis domain={[0.6, 1]} tick={AXIS_TICK} />
          <Tooltip formatter={(v) => fmt(Number(v), 4)} />
          <Legend />
          <Bar dataKey="r2" name="R²" fill="#2563EB" isAnimationActive={false}>
            <LabelList dataKey="r2" position="top" formatter={(v) => fmt(Number(v), 3)} fontSize={10} />
          </Bar>
          <Bar dataKey="adj" name="调整后 R²" fill="#93C5FD" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function CollinearityInstability() {
  const { hist, sdLow, sdHigh, corrLow, corrHigh } = useMemo(() => {
    const ad = SALES_DATA.map((r) => r[0]);
    const price = SALES_DATA.map((r) => r[1]);
    const run = (noise: number, seed: number) => {
      const rng = createRng(seed);
      const est: number[] = [];
      let corrSum = 0;
      for (let k = 0; k < 400; k += 1) {
        const staff = ad.map((a) => 3 + a / 5 + normal(0, noise, rng));
        const y = ad.map((a, i) => 60 + 3 * a - 2 * price[i] + 5 * staff[i] + normal(0, 5, rng));
        const f = ols([ad, price, staff], y, ["a", "p", "s"]);
        if (f.ok && f.coef[1].estimate !== null) est.push(f.coef[1].estimate);
        const ma = ad.reduce((s, v) => s + v, 0) / 8;
        const ms = staff.reduce((s, v) => s + v, 0) / 8;
        let sab = 0;
        let saa = 0;
        let sbb = 0;
        for (let i = 0; i < 8; i += 1) {
          sab += (ad[i] - ma) * (staff[i] - ms);
          saa += (ad[i] - ma) ** 2;
          sbb += (staff[i] - ms) ** 2;
        }
        corrSum += sab / Math.sqrt(saa * sbb);
      }
      const m = est.reduce((s, v) => s + v, 0) / est.length;
      const sd = Math.sqrt(est.reduce((s, v) => s + (v - m) ** 2, 0) / (est.length - 1));
      return { est, sd, corr: corrSum / 400 };
    };
    const low = run(3, 88001);
    const high = run(0.3, 88002);
    const lo = -6;
    const hi = 12;
    const w = 0.75;
    const nb = Math.round((hi - lo) / w);
    const bins = Array.from({ length: nb }, (_, i) => ({ mid: lo + (i + 0.5) * w, low: 0, high: 0 }));
    const put = (arr: number[], key: "low" | "high") => {
      for (const v of arr) {
        const i = Math.floor((v - lo) / w);
        if (i >= 0 && i < nb) bins[i][key] += 1 / arr.length;
      }
    };
    put(low.est, "low");
    put(high.est, "high");
    return { hist: bins.map((b) => ({ ...b, label: fmt(b.mid, 1) })), sdLow: low.sd, sdHigh: high.sd, corrLow: low.corr, corrHigh: high.corr };
  }, []);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
        <KindBadge kind="simulation" /> 真实模型：销售额 = 60 + 3·广告 − 2·价格 + 5·人员 + 误差。每种情形重复 400 次，每次 8 个月，记录广告系数 b₁ 的估计值。
      </div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={hist} margin={{ top: 8, right: 12, left: -8, bottom: 8 }} barGap={0} barCategoryGap={0}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="label" tick={AXIS_TICK} interval={3} />
            <YAxis tick={AXIS_TICK} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
            <Tooltip formatter={(v) => `${fmt(Number(v) * 100, 1)}%`} labelFormatter={(l) => `b₁ ≈ ${l}`} />
            <Legend />
            <ReferenceLine x="3.4" stroke="#16A34A" strokeDasharray="4 4" />
            <Bar dataKey="low" name={`人员与广告相关较弱（平均 r = ${fmt(corrLow, 2)}）`} fill="#2563EB" fillOpacity={0.75} isAnimationActive={false} />
            <Bar dataKey="high" name={`人员几乎随广告同步（平均 r = ${fmt(corrHigh, 3)}）`} fill="#F97316" fillOpacity={0.6} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-[#475569]">
        真实值 b₁ = 3。相关较弱时，估计值的标准差 = {fmt(sdLow, 2)}；高度共线时标准差 = {fmt(sdHigh, 2)}，估计值忽大忽小，甚至变成负数。模型的整体预测仍然不错，但单个系数已不可信。
      </p>
    </div>
  );
}

/* ------------------------------ 第 89 课 ------------------------------ */

function residualSeries(s: "good" | "curve" | "funnel" | "time", seed: number) {
  const pts = generate(s, createRng(seed));
  const f = ols([pts.map((p) => p.x)], pts.map((p) => p.y), ["x"]);
  if (!f.ok) return { pts: [], dw: Number.NaN };
  const d = diagnose(f, [pts.map((p) => p.x)]);
  return { pts: s === "time" ? f.residuals.map((e, i) => ({ x: i + 1, y: e })) : f.fitted.map((v, i) => ({ x: v, y: f.residuals[i] })), dw: d.dw, bp: d.bp?.p ?? Number.NaN };
}

function ResidualPatterns() {
  const panels = useMemo(
    () => [
      { title: "① 合理：随机散布", ...residualSeries("good", 89101), x: "拟合值" },
      { title: "② 弯曲：漏掉非线性", ...residualSeries("curve", 89102), x: "拟合值" },
      { title: "③ 喇叭形：异方差", ...residualSeries("funnel", 89103), x: "拟合值" },
      { title: "④ 成片同号：自相关", ...residualSeries("time", 89104), x: "观测顺序" },
    ],
    [],
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {panels.map((p) => {
        const m = Math.max(...p.pts.map((q) => Math.abs(q.y))) * 1.15 || 1;
        return (
          <div key={p.title} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2">
            <p className="text-xs font-semibold text-[#0F172A]">{p.title}</p>
            <MiniPlot
              points={p.pts.map((q) => ({ ...q, r: 3 }))}
              curves={p.title.startsWith("④") ? [{ pts: p.pts, color: "#94A3B8", width: 1 }] : []}
              hLines={[{ y: 0, color: "#334155", dash: "4 3" }]}
              yDomain={[-m, m]}
              xLabel={p.x}
              ariaLabel={p.title}
              height={190}
            />
            <p className="text-[11px] text-[#64748B]">
              DW = {fmt(p.dw, 2)}，BP 检验 P = {fmt(p.bp ?? Number.NaN, 3)}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function LinearVsQuadratic() {
  const { lin, quad, xs } = useMemo(() => {
    const x = RESIDUAL_TEXTBOOK.map((d) => d[0]);
    const y = RESIDUAL_TEXTBOOK.map((d) => d[1]);
    return { lin: ols(polynomialColumns(x, 1), y, ["x"]), quad: ols(polynomialColumns(x, 2), y, ["x", "x²"]), xs: x };
  }, []);
  if (!lin.ok || !quad.ok) return null;
  const m = Math.max(...lin.residuals.map(Math.abs)) * 1.15;
  const dl = diagnose(lin, polynomialColumns(xs, 1));
  const dq = diagnose(quad, polynomialColumns(xs, 2));
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {[
        { title: "直线模型的残差", f: lin, d: dl, color: "#DC2626" },
        { title: "二次曲线模型的残差", f: quad, d: dq, color: "#16A34A" },
      ].map((p) => (
        <div key={p.title} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2">
          <p className="text-xs font-semibold text-[#0F172A]">{p.title}</p>
          <MiniPlot
            points={xs.map((x, i) => ({ x, y: p.f.residuals[i], color: p.color }))}
            curves={[{ pts: xs.map((x, i) => ({ x, y: p.f.residuals[i] })), color: p.color, width: 1, dash: "3 3" }]}
            hLines={[{ y: 0, color: "#334155", dash: "4 3" }]}
            yDomain={[-m, m]}
            xLabel="运行时间（小时）"
            yLabel="残差（件）"
            ariaLabel={p.title}
            height={220}
          />
          <p className="text-[11px] leading-5 text-[#64748B]">
            σ̂ = {fmt(p.f.sigma, 2)} 件，调整后 R² = {fmt(p.f.adjR2, 4)}，DW = {fmt(p.d.dw, 2)}
          </p>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ 第 90 课 ------------------------------ */

function ModelComparison() {
  const data = useMemo(() => {
    const names = ["运行时间", "温度", "经验"];
    const subsets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
    const y = WORKSHOP_DATA.map((r) => r[3]);
    return subsets.map((vars) => {
      const f = ols(
        vars.map((j) => WORKSHOP_DATA.map((r) => r[j])),
        y,
        vars.map((j) => names[j]),
      );
      if (!f.ok) return { name: "", loocv: 0, adj: 0 };
      const press = f.residuals.reduce((s, e, i) => s + (e / (1 - f.leverage[i])) ** 2, 0);
      return { name: vars.map((j) => names[j]).join("+"), loocv: Math.sqrt(press / f.n), adj: f.adjR2 };
    });
  }, []);
  return (
    <div className="h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 16, right: 8, left: -8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#334155" }} interval={0} />
          <YAxis yAxisId="l" tick={AXIS_TICK} />
          <YAxis yAxisId="r" orientation="right" domain={[0, 1]} tick={AXIS_TICK} />
          <Tooltip formatter={(v) => fmt(Number(v), 3)} />
          <Legend />
          <Bar yAxisId="l" dataKey="loocv" name="留一交叉验证 RMSE（件，越小越好）" fill="#2563EB" isAnimationActive={false}>
            <LabelList dataKey="loocv" position="top" formatter={(v) => fmt(Number(v), 2)} fontSize={10} />
          </Bar>
          <Line yAxisId="r" dataKey="adj" name="调整后 R²（右轴）" stroke="#F97316" strokeWidth={2} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function Overfitting() {
  const data = useMemo(() => {
    const rng = createRng(90002);
    const truth = (x: number) => 20 + 8 * x - 0.5 * x * x;
    const reps = 60;
    const degrees = [1, 2, 3, 4, 5, 6, 7, 8];
    const acc = degrees.map(() => ({ train: 0, test: 0 }));
    const cols = (xs: number[], d: number) => Array.from({ length: d }, (_, k) => xs.map((x) => ((x - 5) / 5) ** (k + 1)));
    for (let r = 0; r < reps; r += 1) {
      const xtr = Array.from({ length: 15 }, () => rng() * 10);
      const ytr = xtr.map((x) => truth(x) + normal(0, 4, rng));
      const xte = Array.from({ length: 200 }, () => rng() * 10);
      const yte = xte.map((x) => truth(x) + normal(0, 4, rng));
      degrees.forEach((d, k) => {
        const f = ols(cols(xtr, d), ytr, Array.from({ length: d }, (_, q) => `x${q}`));
        if (!f.ok) return;
        const beta = f.coef.map((c) => c.estimate ?? 0);
        const pred = (x: number) => beta.reduce((s, b, q) => s + b * (q === 0 ? 1 : ((x - 5) / 5) ** q), 0);
        acc[k].train += f.rmse / reps;
        acc[k].test += Math.sqrt(yte.reduce((s, y, i) => s + (y - pred(xte[i])) ** 2, 0) / yte.length) / reps;
      });
    }
    return degrees.map((d, k) => ({ d, train: acc[k].train, test: acc[k].test }));
  }, []);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
        <KindBadge kind="simulation" /> 真实关系 y = 20 + 8x − 0.5x² + 误差（σ = 4）；每次用 15 个训练点拟合 1～8 次多项式，在 200 个新点上测试，重复 60 次取平均。
      </div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="d" tick={AXIS_TICK} label={{ value: "多项式次数（模型复杂度）", position: "insideBottom", offset: -4, fontSize: 11 }} />
            <YAxis tick={AXIS_TICK} />
            <Tooltip formatter={(v) => fmt(Number(v), 3)} labelFormatter={(l) => `${l} 次多项式`} />
            <Legend verticalAlign="top" height={28} />
            <ReferenceLine y={4} stroke="#16A34A" strokeDasharray="4 4" label={{ value: "噪声 σ = 4", fill: "#16A34A", fontSize: 11, position: "insideBottomRight" }} />
            <Line dataKey="train" name="训练集 RMSE" stroke="#2563EB" strokeWidth={2} isAnimationActive={false} />
            <Line dataKey="test" name="测试集 RMSE" stroke="#F97316" strokeWidth={2.5} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function FigureBody({ id }: { id: Phase17FigureData["id"] }) {
  switch (id) {
    case "fit-and-residuals":
      return <FitAndResiduals />;
    case "extrapolation-risk":
      return <ExtrapolationRisk />;
    case "sse-heatmap":
      return <SseHeatmap />;
    case "why-square":
      return <WhySquare />;
    case "simple-vs-multiple":
      return <SimpleVsMultiple />;
    case "collinearity-instability":
      return <CollinearityInstability />;
    case "residual-patterns":
      return <ResidualPatterns />;
    case "linear-vs-quadratic":
      return <LinearVsQuadratic />;
    case "model-comparison":
      return <ModelComparison />;
    case "overfitting":
      return <Overfitting />;
    default:
      return null;
  }
}

export function Phase17Figure({ figure, index }: Phase17FigureProps) {
  return (
    <figure className="rounded-xl border border-[#E2E8F0] bg-white p-4">
      <p className="mb-3 text-sm font-semibold text-[#0F172A]">
        图 {index}：{figure.title}
      </p>
      <FigureBody id={figure.id} />
      <figcaption className="mt-2 text-xs leading-6 text-[#64748B]">
        <RichText text={figure.caption} />
      </figcaption>
    </figure>
  );
}
