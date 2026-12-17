"use client";

import "katex/dist/katex.min.css";
import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { Plus, Trash2 } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { DensityChart } from "../charts/DensityChart";
import {
  areaBetween,
  clamp,
  exactBetween,
  fnum,
  fpct,
  makeDensity,
  totalArea,
  type DensityModel,
  type DensitySpec,
} from "../utils/continuous";

type PresetId = "uniform" | "weight" | "exponential";

interface Preset {
  id: PresetId;
  label: string;
  spec: DensitySpec;
  a: number;
  b: number;
  step: number;
  xLabel: string;
  unit: string;
}

const PRESETS: Preset[] = [
  { id: "uniform", label: "均匀分布 U(0,10)（从零理解面积）", spec: { kind: "uniform", a: 0, b: 10 }, a: 2, b: 6, step: 0.1, xLabel: "x", unit: "" },
  { id: "weight", label: "产品重量（钟形密度，μ=500，σ=0.5）", spec: { kind: "bell", mu: 500, sigma: 0.5 }, a: 499, b: 501, step: 0.01, xLabel: "重量 x（克）", unit: "克" },
  { id: "exponential", label: "设备故障等待时间 Exp(0.5)", spec: { kind: "exponential", lambda: 0.5 }, a: 1, b: 4, step: 0.1, xLabel: "等待时间 x（小时）", unit: "小时" },
];

interface Saved {
  a: number;
  b: number;
  p: number;
}

/** 数字转 TeX：去掉多余的 0 */
function tex(value: number, digits = 4): string {
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

function stepsFor(preset: Preset, model: DensityModel, a: number, b: number, p: number): string[] {
  const head = `P(${tex(a, 3)}\\leq X\\leq ${tex(b, 3)})=\\int_{${tex(a, 3)}}^{${tex(b, 3)}} f(x)\\,dx`;
  if (preset.id === "uniform") {
    const c = Math.max(a, 0);
    const d = Math.min(b, 10);
    if (!(d > c)) {
      return [head, "=0\\quad\\text{（区间完全落在 [0,10] 之外，那里没有密度）}"];
    }
    return [
      head,
      `=\\int_{${tex(c, 3)}}^{${tex(d, 3)}}\\frac{1}{10}\\,dx`,
      `=\\frac{1}{10}\\left[x\\right]_{${tex(c, 3)}}^{${tex(d, 3)}}=\\frac{1}{10}\\left(${tex(d, 3)}-${tex(c, 3)}\\right)`,
      `=\\frac{1}{10}\\times${tex(d - c, 3)}=${tex(p, 4)}`,
    ];
  }
  if (preset.id === "exponential") {
    const c = Math.max(a, 0);
    const d = Math.max(b, 0);
    return [
      head,
      `=\\int_{${tex(c, 3)}}^{${tex(d, 3)}}0.5\\,e^{-0.5x}\\,dx=\\left[-e^{-0.5x}\\right]_{${tex(c, 3)}}^{${tex(d, 3)}}`,
      `=e^{-0.5\\times${tex(c, 3)}}-e^{-0.5\\times${tex(d, 3)}}=${tex(Math.exp(-0.5 * c), 4)}-${tex(Math.exp(-0.5 * d), 4)}`,
      `=${tex(p, 4)}`,
    ];
  }
  return [
    head,
    `=F(${tex(b, 3)})-F(${tex(a, 3)})=${tex(model.cdf(b), 4)}-${tex(model.cdf(a), 4)}`,
    `=${tex(p, 4)}\\quad\\text{（钟形曲线的原函数没有初等表达式，这里用数值积分）}`,
  ];
}

/** 第 33 课：互动面积计算器——拖动边界 a、b，阴影面积 = 区间概率 */
export function AreaCalculator() {
  const [presetId, setPresetId] = useState<PresetId>("uniform");
  const preset = PRESETS.find((item) => item.id === presetId) ?? PRESETS[0];
  const [a, setA] = useState(preset.a);
  const [b, setB] = useState(preset.b);
  const [saved, setSaved] = useState<Saved[]>([]);

  const model = useMemo(() => makeDensity(preset.spec), [preset]);
  const [v0, v1] = model.view;
  const lo = clamp(Math.min(a, b), v0, v1);
  const hi = clamp(Math.max(a, b), v0, v1);

  const prob = useMemo(() => areaBetween(model, lo, hi), [model, lo, hi]);
  const exact = exactBetween(model, lo, hi);
  const total = useMemo(() => totalArea(model), [model]);
  const steps = stepsFor(preset, model, lo, hi, prob);

  function choosePreset(id: PresetId) {
    const next = PRESETS.find((item) => item.id === id);
    if (!next) {
      return;
    }
    setPresetId(id);
    setA(next.a);
    setB(next.b);
    setSaved([]);
  }

  function saveInterval() {
    setSaved((prev) => [...prev.slice(-3), { a: lo, b: hi, p: prob }]);
  }

  const sliderMin = Math.round(v0 * 100) / 100;
  const sliderMax = Math.round(v1 * 100) / 100;

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="选择密度曲线">
          {PRESETS.map((item) => (
            <Chip key={item.id} active={presetId === item.id} onClick={() => choosePreset(item.id)}>
              {item.label}
            </Chip>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <SliderField
            label="区间左边界 a"
            value={lo}
            min={sliderMin}
            max={sliderMax}
            step={preset.step}
            format={(v) => `${tex(v, 3)} ${preset.unit}`}
            onChange={(v) => {
              setA(v);
              if (v > hi) {
                setB(v);
              } else {
                setB(hi);
              }
            }}
          />
          <SliderField
            label="区间右边界 b"
            value={hi}
            min={sliderMin}
            max={sliderMax}
            step={preset.step}
            format={(v) => `${tex(v, 3)} ${preset.unit}`}
            onChange={(v) => {
              setB(v);
              if (v < lo) {
                setA(v);
              } else {
                setA(lo);
              }
            }}
          />
        </div>
      </div>

      <DensityChart
        model={model}
        range={[lo, hi]}
        onRangeChange={(na, nb) => {
          setA(na);
          setB(nb);
        }}
        step={preset.step}
        xLabel={preset.xLabel}
        yLabel="密度 f(x)"
        ariaLabel={`${model.name} 的密度曲线与区间 ${tex(lo, 3)} 到 ${tex(hi, 3)} 的阴影面积`}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="当前区间" value={`[${tex(lo, 3)}, ${tex(hi, 3)}]`} tone="blue" />
        <StatCard label="积分下限 / 上限" value={`${tex(lo, 3)} / ${tex(hi, 3)}`} tone="slate" />
        <StatCard label="区间概率（阴影面积）" value={fnum(prob, 4)} tone="green" hint={fpct(prob, 2)} />
        <StatCard label="整个区间的总概率" value={fnum(total, 6)} tone={Math.abs(total - 1) < 1e-4 ? "green" : "red"} hint="∫f(x)dx，−∞ 到 +∞" />
      </div>

      <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-white p-4">
        <h4 className="text-sm font-semibold text-[#1D4ED8]">积分计算过程</h4>
        <div className="overflow-x-auto">
          {steps.map((line, index) => (
            <BlockMath key={index} math={line} />
          ))}
        </div>
        <p className="text-xs leading-6 text-[#64748B]">
          数值积分（复合 Simpson，2000 段）= {fnum(prob, 8)}；用分布函数核对 F(b)−F(a) = {fnum(exact, 8)}；差值 {Math.abs(prob - exact).toExponential(1)}。
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#0F172A]">多个区间对比（最多保留最近 4 个）</h4>
          <div className="flex gap-2">
            <ActionButton variant="primary" onClick={saveInterval}>
              <Plus className="h-4 w-4" />
              保存当前区间
            </ActionButton>
            <ActionButton onClick={() => setSaved([])} disabled={saved.length === 0}>
              <Trash2 className="h-4 w-4" />
              清空
            </ActionButton>
          </div>
        </div>
        {saved.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#CBD5E1] px-3 py-4 text-center text-sm text-[#64748B]">
            调整区间后点击“保存当前区间”，可以把几个区间的概率放在一起比较。
          </p>
        ) : (
          <ul className="space-y-2">
            {saved.map((item, index) => (
              <li key={`${item.a}-${item.b}-${index}`} className="grid grid-cols-[8.5rem_1fr_4.5rem] items-center gap-3 text-sm">
                <span className="tabular-nums text-[#334155]">
                  [{tex(item.a, 3)}, {tex(item.b, 3)}]
                </span>
                <span className="h-3 overflow-hidden rounded-full bg-[#E2E8F0]">
                  <span className="block h-full rounded-full bg-[#2563EB]" style={{ width: `${clamp(item.p, 0, 1) * 100}%` }} />
                </span>
                <span className="text-right font-semibold tabular-nums text-[#1D4ED8]">{fnum(item.p, 4)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
          <h4 className="mb-2 text-sm font-semibold text-[#166534]">端点算不算进去？结果一样</h4>
          <table className="w-full text-sm text-[#166534]">
            <tbody>
              {[
                ["P(a ≤ X ≤ b)", prob],
                ["P(a < X < b)", prob],
                ["P(a ≤ X < b)", prob],
                ["P(a < X ≤ b)", prob],
              ].map(([label, value]) => (
                <tr key={String(label)} className="border-b border-[#DCFCE7] last:border-0">
                  <td className="py-1">{label}</td>
                  <td className="py-1 text-right font-semibold tabular-nums">{fnum(Number(value), 6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Notice tone="blue">
          <RichText text="单个端点没有宽度，也就没有面积：$P(X=a)=P(X=b)=0$。所以连续型随机变量的区间概率，端点包含与否都一样；这和离散型（$P(X\leq3)\neq P(X<3)$）完全不同。" />
        </Notice>
      </div>
    </div>
  );
}
