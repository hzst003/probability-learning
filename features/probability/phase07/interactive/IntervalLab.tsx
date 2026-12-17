"use client";

import "katex/dist/katex.min.css";
import { useState } from "react";
import { BlockMath } from "react-katex";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { NormalChart } from "../charts/NormalChart";
import { PassSigmaChart } from "../charts/PassSigmaChart";
import { clamp, fnum, fpct, normalPdf, passRate, sigmaForPassRate } from "../utils/normal";

const X_MIN = 478;
const X_MAX = 522;
const GAP = 0.1;
const SIGMA_PRESETS = [3, 2.5, 2, 1.5, 1] as const;
const TARGETS = [0.95, 0.99, 0.9973] as const;

function tex(value: number, digits = 4): string {
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** 第 38 课：产品合格率计算器——绿色合格区间、红色不合格区间；再通过调整 σ 做生产优化实验 */
export function IntervalLab() {
  const [mu, setMu] = useState(500);
  const [sigma, setSigma] = useState(2);
  const [lower, setLower] = useState(496);
  const [upper, setUpper] = useState(504);
  const [target, setTarget] = useState<number>(0.9973);

  const r = passRate(mu, sigma, lower, upper);
  const f = (x: number) => normalPdf(x, mu, sigma);
  const peak = f(mu);
  const need = sigmaForPassRate(mu, lower, upper, target);
  const inside = mu >= lower && mu <= upper;
  const per10000 = r.fail * 10000;

  function setLow(value: number) {
    setLower(clamp(value, X_MIN, upper - GAP));
  }
  function setUp(value: number) {
    setUpper(clamp(value, lower + GAP, X_MAX));
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <SliderField label="平均值 μ" value={mu} min={490} max={510} step={0.5} format={(v) => `${v.toFixed(1)} 克`} onChange={setMu} />
          <SliderField label="标准差 σ（必须大于 0）" value={sigma} min={0.3} max={6} step={0.1} format={(v) => `${v.toFixed(1)} 克`} onChange={setSigma} />
          <SliderField label="合格下限 L" value={lower} min={X_MIN} max={X_MAX} step={0.5} format={(v) => `${v.toFixed(1)} 克`} onChange={setLow} />
          <SliderField label="合格上限 U" value={upper} min={X_MIN} max={X_MAX} step={0.5} format={(v) => `${v.toFixed(1)} 克`} onChange={setUp} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setMu(500);
              setSigma(2);
              setLower(496);
              setUpper(504);
            }}
          >
            恢复默认（500，2，496~504）
          </ActionButton>
        </div>
      </div>

      <NormalChart
        xMin={X_MIN}
        xMax={X_MAX}
        yMax={Math.max(peak * 1.25, 0.05)}
        curves={[{ fn: f, color: "#1D4ED8" }]}
        shades={[
          { lo: X_MIN, hi: lower, color: "#EF4444", opacity: 0.5, label: `不合格（偏轻）：${fpct(r.below, 3)}` },
          { lo: lower, hi: upper, color: "#22C55E", opacity: 0.5, label: `合格：${fpct(r.pass, 3)}` },
          { lo: upper, hi: X_MAX, color: "#EF4444", opacity: 0.5, label: `不合格（偏重）：${fpct(r.above, 3)}` },
        ]}
        markers={[{ x: mu, label: `μ=${fnum(mu, 1)}`, color: "#1D4ED8", dashed: false, align: "middle" }]}
        handles={[
          { id: "L", x: lower, color: "#15803D", label: "合格下限 L", short: "L" },
          { id: "U", x: upper, color: "#15803D", label: "合格上限 U", short: "U" },
        ]}
        onHandleChange={(id, x) => (id === "L" ? setLow(x) : setUp(x))}
        step={0.5}
        xLabel="产品重量 x（克）"
        yLabel="概率密度 f(x)"
        ariaLabel={`正态分布 N(${mu}, ${sigma}²) 的合格区间 ${lower} 到 ${upper} 克`}
        readout={(x) => `x = ${fnum(x, 2)} 克，Z = ${fnum((x - mu) / sigma, 2)}，f(x) = ${fnum(f(x), 4)}`}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="合格概率 P(L≤X≤U)" value={fpct(r.pass, 3)} tone="green" hint={fnum(r.pass, 6)} />
        <StatCard label="低于下限 P(X<L)" value={fpct(r.below, 3)} tone="red" hint={fnum(r.below, 6)} />
        <StatCard label="高于上限 P(X>U)" value={fpct(r.above, 3)} tone="red" hint={fnum(r.above, 6)} />
        <StatCard label="总不合格率" value={fpct(r.fail, 3)} tone="red" hint={`每 10000 件约 ${fnum(per10000, 1)} 件不合格`} />
      </div>

      <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-white p-4">
        <h4 className="text-sm font-semibold text-[#1D4ED8]">标准化与数值计算过程</h4>
        <div className="overflow-x-auto">
          <BlockMath math={`z_L=\\frac{L-\\mu}{\\sigma}=\\frac{${tex(lower, 3)}-${tex(mu, 3)}}{${tex(sigma, 3)}}=${tex(r.zLow, 4)},\\qquad z_U=\\frac{U-\\mu}{\\sigma}=\\frac{${tex(upper, 3)}-${tex(mu, 3)}}{${tex(sigma, 3)}}=${tex(r.zHigh, 4)}`} />
          <BlockMath math={`P(L\\leq X\\leq U)=P(${tex(r.zLow, 4)}\\leq Z\\leq ${tex(r.zHigh, 4)})=\\Phi(${tex(r.zHigh, 4)})-\\Phi(${tex(r.zLow, 4)})`} />
          <BlockMath math={`=${tex(r.cdfHigh, 6)}-${tex(r.cdfLow, 6)}=${tex(r.pass, 6)}`} />
        </div>
        <p className="text-xs leading-6 text-[#64748B]">
          Φ(z) 由误差函数 erfc 的高精度算法计算（不是矩形近似）。不合格率 = Φ(z_L) + [1 − Φ(z_U)] = {fnum(r.below, 6)} + {fnum(r.above, 6)} = {fnum(r.fail, 6)}。
        </p>
      </div>

      <div className="space-y-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
        <div>
          <h4 className="text-base font-semibold text-[#166534]">生产优化实验：合格范围不变，降低标准差</h4>
          <p className="mt-1 text-sm leading-7 text-[#166534]">
            保持 μ={fnum(mu, 1)} 克、合格范围 {fnum(lower, 1)}~{fnum(upper, 1)} 克不变，只调整 σ（机器更稳定）。点击下面的 σ，上方的曲线和概率会同步变化。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="选择标准差">
          {SIGMA_PRESETS.map((value) => (
            <Chip key={value} active={Math.abs(sigma - value) < 1e-9} onClick={() => setSigma(value)}>
              σ = {value} 克
            </Chip>
          ))}
        </div>
        <PassSigmaChart mu={mu} lower={lower} upper={upper} sigma={sigma} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-sm text-[#166534]">
            <thead>
              <tr className="border-b border-[#BBF7D0] text-xs">
                <th className="py-1.5 font-medium">σ（克）</th>
                <th className="py-1.5 text-right font-medium">z = (U−μ)/σ</th>
                <th className="py-1.5 text-right font-medium">合格率</th>
                <th className="py-1.5 text-right font-medium">不合格率</th>
                <th className="py-1.5 text-right font-medium">每 10000 件不合格</th>
              </tr>
            </thead>
            <tbody>
              {SIGMA_PRESETS.map((value) => {
                const row = passRate(mu, value, lower, upper);
                return (
                  <tr key={value} className={`border-b border-[#DCFCE7] last:border-0 ${Math.abs(sigma - value) < 1e-9 ? "bg-white font-semibold" : ""}`}>
                    <td className="py-1.5 tabular-nums">{value}</td>
                    <td className="py-1.5 text-right tabular-nums">{fnum(row.zHigh, 3)}</td>
                    <td className="py-1.5 text-right tabular-nums">{fpct(row.pass, 4)}</td>
                    <td className="py-1.5 text-right tabular-nums">{fpct(row.fail, 4)}</td>
                    <td className="py-1.5 text-right tabular-nums">{fnum(row.fail * 10000, 1)} 件</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-2 rounded-lg border border-[#BBF7D0] bg-white p-3">
          <p className="text-sm font-semibold text-[#166534]">反过来问：想要的合格率，需要把 σ 降到多少？</p>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="目标合格率">
            {TARGETS.map((value) => (
              <Chip key={value} active={target === value} onClick={() => setTarget(value)}>
                目标 {(value * 100).toFixed(value === 0.9973 ? 2 : 0)}%
              </Chip>
            ))}
          </div>
          {need !== null ? (
            <p className="text-sm leading-7 text-[#166534]">
              要使合格率达到 {(target * 100).toFixed(target === 0.9973 ? 2 : 0)}%，标准差需要不超过 <span className="text-lg font-bold">{fnum(need, 3)}</span> 克（当前 σ = {fnum(sigma, 2)} 克）。
              {" "}
              <button type="button" onClick={() => setSigma(clamp(Math.round(need * 10) / 10, 0.3, 6))} className="font-semibold text-[#2563EB] underline">
                应用到滑块（取 0.1 的整数倍）
              </button>
            </p>
          ) : (
            <p className="text-sm leading-7 text-[#991B1B]">
              {inside ? "这个目标在当前合格范围内无法达到。" : "平均值 μ 在合格范围之外时，合格率不随 σ 单调变化，请先把 μ 调到合格范围内。"}
            </p>
          )}
        </div>
        <Notice tone="green">
          <RichText text="规律：合格范围固定时，$\sigma$ 越小，曲线越集中在 $\mu$ 附近，$z=\dfrac{U-\mu}{\sigma}$ 越大，合格率越接近 100%。但如果 $\mu$ 偏离合格范围中心，只靠降低 $\sigma$ 也不一定有效——先要让平均值居中。" />
        </Notice>
      </div>
    </div>
  );
}
