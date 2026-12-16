"use client";

import { useState } from "react";
import "katex/dist/katex.min.css";
import { BlockMath } from "react-katex";
import { SliderField } from "../components/SliderField";
import { bayes, formatPercent, formatProb, frequencyTable } from "../utils/probability";
import { BayesFrequencyChart } from "../visuals/BayesFrequencyChart";

const TOTAL = 10000;

/**
 * 内部全部使用整数：先验用“万分点”（1—5000，即 0.01%—50%，步长 0.01%）。
 * 灵敏度、误报率使用“千分点”，再统一换算为 0—1 的概率，避免浮点累积误差。
 */
const DEFAULT = { prior: 200, sensitivity: 950, falsePositive: 50 };

const PRESETS = [
  { label: "课程数据：2%", prior: 200 },
  { label: "不合格率 1%", prior: 100 },
  { label: "不合格率 10%", prior: 1000 },
  { label: "不合格率 50%", prior: 5000 },
];

export function BayesCalculator() {
  const [prior, setPrior] = useState(DEFAULT.prior);
  const [sensitivity, setSensitivity] = useState(DEFAULT.sensitivity);
  const [falsePositive, setFalsePositive] = useState(DEFAULT.falsePositive);

  const input = {
    prior: prior / 10000,
    sensitivity: sensitivity / 1000,
    falsePositive: falsePositive / 1000,
  };
  const r = bayes(input);
  const f = frequencyTable(TOTAL, input);
  const posterior = r.posterior;
  const ratio = posterior !== null && input.prior > 0 ? posterior / input.prior : null;

  const p = (x: number) => formatProb(x, 4);
  const texLines =
    posterior === null
      ? []
      : [
          `P(A\\mid B)=\\dfrac{P(B\\mid A)P(A)}{P(B\\mid A)P(A)+P(B\\mid A^{c})P(A^{c})}`,
          `=\\dfrac{${p(input.sensitivity)}\\times${p(input.prior)}}{${p(input.sensitivity)}\\times${p(input.prior)}+${p(input.falsePositive)}\\times${p(1 - input.prior)}}`,
          `=\\dfrac{${p(r.truePositive)}}{${p(r.truePositive)}+${p(r.falsePositiveJoint)}}=\\dfrac{${p(r.truePositive)}}{${p(r.pPositive)}}\\approx${formatProb(posterior, 4)}`,
        ];

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="先验概率预设">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              aria-pressed={prior === preset.prior}
              onClick={() => setPrior(preset.prior)}
              className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                prior === preset.prior
                  ? "border-[#2563EB] bg-[#2563EB] text-white"
                  : "border-[#CBD5E1] bg-white text-[#475569] hover:border-[#2563EB]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <SliderField
            label="产品不合格率（先验概率 P(A)）"
            value={prior}
            min={1}
            max={5000}
            step={1}
            format={(v) => `${(v / 100).toFixed(2)}%`}
            onChange={setPrior}
          />
          <SliderField
            label="检测灵敏度 P(阳性|不合格)"
            value={sensitivity}
            min={0}
            max={1000}
            step={5}
            format={(v) => `${(v / 10).toFixed(1)}%`}
            onChange={setSensitivity}
          />
          <SliderField
            label="误报率 P(阳性|合格)"
            value={falsePositive}
            min={0}
            max={500}
            step={5}
            format={(v) => `${(v / 10).toFixed(1)}%`}
            onChange={setFalsePositive}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3" role="status">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-center">
          <p className="text-xs text-[#64748B]">先验概率 P(A)（检测之前）</p>
          <p className="text-2xl font-bold text-[#334155]">{formatPercent(input.prior, 2)}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-center">
          <p className="text-xs text-[#64748B]">检测为阳性的概率 P(B)</p>
          <p className="text-2xl font-bold text-[#334155]">{formatPercent(r.pPositive, 3)}</p>
        </div>
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-center">
          <p className="text-xs text-[#166534]">后验概率 P(A|B)（阳性之后）</p>
          <p className="text-2xl font-bold text-[#166534]">
            {posterior === null ? "—" : formatPercent(posterior, 2)}
          </p>
        </div>
      </div>

      {posterior === null ? (
        <p className="rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 text-sm text-[#9A3412]">
          当前设置下检测不可能为阳性（P(B)=0），后验概率没有意义。请提高灵敏度或误报率。
        </p>
      ) : (
        <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
          <p className="text-sm font-semibold text-[#1D4ED8]">贝叶斯公式代入当前数字</p>
          <div className="lesson-formula-scroll text-center">
            {texLines.map((line, index) => (
              <BlockMath key={index} math={line} />
            ))}
          </div>
          <p className="text-sm leading-7 text-[#1E3A8A]">
            检测之前不合格的概率是 {formatPercent(input.prior, 2)}，检测为阳性之后变为 {formatPercent(posterior, 2)}
            {ratio !== null ? `（约为原来的 ${formatProb(ratio, 2)} 倍）` : ""}。
            {posterior < input.sensitivity
              ? `注意：后验概率 ${formatPercent(posterior, 2)} 小于灵敏度 ${formatPercent(input.sensitivity, 1)}，因为不合格品相对太少，误报占了很大比例。`
              : `此时后验概率不低于灵敏度，说明不合格率已经足够高，误报占比较小。`}
          </p>
          <p className="text-sm leading-7 text-[#1E3A8A]">
            检测为阴性时，仍然不合格的概率 P(A|阴性) ={" "}
            {r.posteriorGivenNegative === null ? "—" : formatPercent(r.posteriorGivenNegative, 3)}。
          </p>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#0F172A]">换算成 {TOTAL} 个产品的频数</p>
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full min-w-[420px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#EFF6FF] text-[#1D4ED8]">
                <th className="px-3 py-2"></th>
                <th className="px-3 py-2">检测阳性</th>
                <th className="px-3 py-2">检测阴性</th>
                <th className="px-3 py-2">合计</th>
              </tr>
            </thead>
            <tbody className="text-[#334155]">
              <tr className="border-t border-[#E2E8F0]">
                <th className="px-3 py-2 font-medium">真不合格</th>
                <td className="px-3 py-2 font-semibold text-[#1D4ED8]">{f.truePositive}</td>
                <td className="px-3 py-2">{f.falseNegative}</td>
                <td className="px-3 py-2">{f.bad}</td>
              </tr>
              <tr className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
                <th className="px-3 py-2 font-medium">真合格</th>
                <td className="px-3 py-2 font-semibold text-[#C2410C]">{f.falsePositive}</td>
                <td className="px-3 py-2">{f.trueNegative}</td>
                <td className="px-3 py-2">{f.good}</td>
              </tr>
              <tr className="border-t border-[#E2E8F0]">
                <th className="px-3 py-2 font-medium">合计</th>
                <td className="px-3 py-2 font-semibold">{f.positives}</td>
                <td className="px-3 py-2">{f.negatives}</td>
                <td className="px-3 py-2">{f.total}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs leading-6 text-[#64748B]">
          频数由概率乘以 {TOTAL} 后四舍五入得到，当参数不能整除时是近似值；上方的概率结果是精确计算，不依赖四舍五入。
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-2">
        <BayesFrequencyChart total={TOTAL} input={input} />
      </div>
    </div>
  );
}
