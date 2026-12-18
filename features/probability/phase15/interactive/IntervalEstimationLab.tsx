"use client";

import "katex/dist/katex.min.css";
import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { fmt } from "../../phase14/utils/statistics";
import { IntervalNumberLine } from "../components/IntervalGraphics";
import { NumberField } from "../components/NumberField";
import { computeInterval } from "../utils/confidence-interval";

const LEVELS = [0.9, 0.95, 0.99] as const;
const WIDTH_CURVE_N = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 300, 400, 500, 700, 1000];

function pct(c: number) {
  return `${Math.round(c * 100)}%`;
}

/** 第 77 课：区间估计计算器 */
export function IntervalEstimationLab() {
  const [xbar, setXbar] = useState(100);
  const [sd, setSd] = useState(2);
  const [sigmaKnown, setSigmaKnown] = useState(true);
  const [n, setN] = useState(100);
  const [confidence, setConfidence] = useState<number>(0.95);
  const [autoScale, setAutoScale] = useState(false);

  const result = computeInterval({ xbar, sd, n, confidence, sigmaKnown });

  const levelRows = LEVELS.map((c) => ({ c, r: computeInterval({ xbar, sd, n, confidence: c, sigmaKnown }) }));

  const curve = useMemo(
    () =>
      WIDTH_CURVE_N.map((size) => {
        const z = computeInterval({ xbar: 0, sd, n: size, confidence, sigmaKnown: true });
        const t = computeInterval({ xbar: 0, sd, n: size, confidence, sigmaKnown: false });
        return { n: size, z: z.ok ? z.width : null, t: t.ok ? t.width : null };
      }),
    [sd, confidence],
  );

  const half = result.ok && autoScale ? Math.max(result.margin * 1.35, 1e-6) : 1.5 * sd;
  const domain: [number, number] = [xbar - half, xbar + half];
  const sdSym = sigmaKnown ? "\\sigma" : "s";
  const critTex = sigmaKnown ? "z_{\\alpha/2}" : `t_{\\alpha/2,\\,${n - 1}}`;

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField label="样本均值 x̄" unit="mm" value={xbar} min={-1e6} max={1e6} step={0.1} onChange={setXbar} />
          <NumberField
            label={sigmaKnown ? "总体标准差 σ（已知）" : "样本标准差 s"}
            unit="mm"
            value={sd}
            min={0.001}
            max={1000}
            step={0.1}
            onChange={setSd}
          />
          <NumberField label="样本数量 n" unit="1 ～ 10000" value={n} min={1} max={10000} integer onChange={setN} />
        </div>
        <label className="block text-sm text-[#334155]">
          拖动改变样本数量：<span className="font-semibold tabular-nums text-[#2563EB]">n = {n}</span>
          <input
            type="range"
            min={2}
            max={500}
            step={1}
            value={Math.min(500, Math.max(2, n))}
            onChange={(e) => setN(Number(e.target.value))}
            className="mt-2 w-full accent-[#2563EB]"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B]">总体标准差：</span>
          <Chip active={sigmaKnown} onClick={() => setSigmaKnown(true)}>
            已知（z 区间）
          </Chip>
          <Chip active={!sigmaKnown} onClick={() => setSigmaKnown(false)}>
            未知，用 s（t 区间）
          </Chip>
          <span className="ml-2 text-xs font-medium text-[#64748B]">置信水平：</span>
          {LEVELS.map((c) => (
            <Chip key={c} active={confidence === c} onClick={() => setConfidence(c)}>
              {pct(c)}
            </Chip>
          ))}
        </div>
      </div>

      {result.ok ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard label={`标准误 SE = ${sigmaKnown ? "σ" : "s"}/√n`} value={`${fmt(result.se, 5)} mm`} />
            <StatCard
              label={sigmaKnown ? "临界值 z(α/2)" : `临界值 t(α/2, ${result.df})`}
              value={fmt(result.critical, 5)}
              hint={sigmaKnown ? "标准正态分布" : `自由度 n − 1 = ${result.df}`}
            />
            <StatCard label="误差范围 E = 临界值 × SE" value={`${fmt(result.margin, 5)} mm`} tone="orange" />
            <StatCard label="置信区间下限" value={`${fmt(result.lower, 4)} mm`} tone="blue" />
            <StatCard label="置信区间上限" value={`${fmt(result.upper, 4)} mm`} tone="blue" />
            <StatCard label="区间宽度 2E" value={`${fmt(result.width, 4)} mm`} />
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">
                数轴：下限 —— 样本均值 —— 上限（{pct(confidence)} 置信区间）
              </p>
              <Chip active={autoScale} onClick={() => setAutoScale((v) => !v)}>
                {autoScale ? "自动缩放（点击改为固定刻度）" : "固定刻度（点击改为自动缩放）"}
              </Chip>
            </div>
            <p className="mb-1 text-xs text-[#64748B]">固定刻度下拖动样本数量，可以直接看到区间宽度的变化；区间超出刻度时以箭头标出。</p>
            <IntervalNumberLine lower={result.lower} center={xbar} upper={result.upper} domain={domain} />
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <p className="mb-2 text-sm font-semibold text-[#0F172A]">本次计算的完整步骤</p>
            <div className="overflow-x-auto text-sm">
              <BlockMath math={`\\mathrm{SE}=\\dfrac{${sdSym}}{\\sqrt n}=\\dfrac{${fmt(sd, 4)}}{\\sqrt{${n}}}=${fmt(result.se, 5)}`} />
              <BlockMath math={`${critTex}=${fmt(result.critical, 5)}\\quad(\\text{置信水平 }${Math.round(confidence * 100)}\\%,\\ \\alpha=${fmt(1 - confidence, 2)})`} />
              <BlockMath math={`E=${fmt(result.critical, 5)}\\times${fmt(result.se, 5)}=${fmt(result.margin, 5)}`} />
              <BlockMath math={`${fmt(xbar, 4)}\\pm${fmt(result.margin, 5)}\\ \\Rightarrow\\ [${fmt(result.lower, 4)},\\ ${fmt(result.upper, 4)}]`} />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full min-w-[520px] text-left text-sm tabular-nums">
              <thead className="bg-[#F8FAFC] text-xs text-[#64748B]">
                <tr>
                  <th className="px-3 py-2">置信水平</th>
                  <th className="px-3 py-2">临界值</th>
                  <th className="px-3 py-2">误差范围</th>
                  <th className="px-3 py-2">下限</th>
                  <th className="px-3 py-2">上限</th>
                  <th className="px-3 py-2">宽度</th>
                </tr>
              </thead>
              <tbody>
                {levelRows.map(({ c, r }) =>
                  r.ok ? (
                    <tr key={c} className={`border-t border-[#F1F5F9] ${c === confidence ? "bg-[#EFF6FF]" : ""}`}>
                      <td className="px-3 py-2 font-semibold text-[#2563EB]">{pct(c)}</td>
                      <td className="px-3 py-2">{fmt(r.critical, 4)}</td>
                      <td className="px-3 py-2">{fmt(r.margin, 4)}</td>
                      <td className="px-3 py-2">{fmt(r.lower, 4)}</td>
                      <td className="px-3 py-2">{fmt(r.upper, 4)}</td>
                      <td className="px-3 py-2">{fmt(r.width, 4)}</td>
                    </tr>
                  ) : null,
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <Notice tone="red">{result.message}</Notice>
      )}

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="mb-1 text-sm font-semibold text-[#0F172A]">区间宽度随样本数量变化（{pct(confidence)}，标准差 = {fmt(sd, 2)}）</p>
        <p className="mb-2 text-xs text-[#64748B]">蓝线：σ 已知的 z 区间；橙线：σ 未知、s 取同样数值时的 t 区间。竖线为当前 n。</p>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve} margin={{ top: 8, right: 16, left: -4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="n" type="number" scale="log" domain={[2, 1000]} ticks={[2, 5, 10, 30, 100, 300, 1000]} tick={{ fontSize: 10, fill: "#64748B" }} allowDataOverflow />
              <YAxis tick={{ fontSize: 10, fill: "#64748B" }} domain={[0, (dataMax: number) => Math.min(dataMax, 6 * sd)]} allowDataOverflow tickFormatter={(v: number) => fmt(v, 1)} />
              <Tooltip formatter={(v) => `${fmt(Number(v), 4)} mm`} labelFormatter={(l) => `n = ${l}`} />
              <Legend />
              <Line dataKey="z" name="z 区间宽度" stroke="#2563EB" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="t" name="t 区间宽度" stroke="#F97316" strokeWidth={2} dot={false} isAnimationActive={false} />
              {n >= 2 && n <= 1000 ? <ReferenceLine x={n} stroke="#0F172A" strokeDasharray="4 4" /> : null}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <Notice tone="orange">
        σ 未知时用 t 区间（自由度 n − 1）。小样本时要求总体近似正态、没有明显偏斜或极端值；样本较大时对正态性的要求可放宽。置信区间描述的是总体均值的范围，不是单件产品长度的范围。
      </Notice>
    </div>
  );
}
