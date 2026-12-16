"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { SliderField } from "../components/SliderField";
import { checkIndependence, formatProb } from "../utils/probability";
import { IndependenceMosaic } from "../visuals/IndependenceMosaic";

/** 概率滑块的最小单位：0.0001（万分之一） */
const UNIT = 10000;

interface Preset {
  id: string;
  label: string;
  note: string;
  pA: number;
  pB: number;
  /** null 表示“独立”：P(A∩B) = P(A)P(B) */
  pAB: number | null;
}

const PRESETS: Preset[] = [
  {
    id: "independent",
    label: "两台机器互相独立",
    note: "P(A∩B) = P(A)P(B) = 0.0006",
    pA: 0.02,
    pB: 0.03,
    pAB: null,
  },
  {
    id: "shared",
    label: "共用同一个电源",
    note: "电源故障时两台同时停机，P(A∩B) = 0.01（表 3 的数据）",
    pA: 0.02,
    pB: 0.03,
    pAB: 0.01,
  },
  {
    id: "exclusive",
    label: "互斥（不会同一天都故障）",
    note: "P(A∩B) = 0",
    pA: 0.02,
    pB: 0.03,
    pAB: 0,
  },
];

export function IndependenceCalculator() {
  const [pA, setPA] = useState(0.02);
  const [pB, setPB] = useState(0.03);
  const [pAB, setPAB] = useState(0.02 * 0.03);

  const result = checkIndependence({ pA, pB, pAB });
  const lowSlider = Math.ceil(result.lowerBound * UNIT - 1e-9);
  const highSlider = Math.floor(result.upperBound * UNIT + 1e-9);

  function clampJoint(a: number, b: number, joint: number): number {
    const lower = Math.max(0, a + b - 1);
    const upper = Math.min(a, b);
    return Math.min(Math.max(joint, lower), upper);
  }

  function applyPreset(preset: Preset) {
    setPA(preset.pA);
    setPB(preset.pB);
    setPAB(preset.pAB === null ? preset.pA * preset.pB : preset.pAB);
  }

  const activePreset = PRESETS.find((preset) => {
    const joint = preset.pAB === null ? preset.pA * preset.pB : preset.pAB;
    return (
      Math.abs(preset.pA - pA) < 1e-12 &&
      Math.abs(preset.pB - pB) < 1e-12 &&
      Math.abs(joint - pAB) < 1e-12
    );
  });

  const ratio = result.product > 0 ? pAB / result.product : null;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#0F172A]">快速选择情形</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="预设情形">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={activePreset?.id === preset.id}
              onClick={() => applyPreset(preset)}
              className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                activePreset?.id === preset.id
                  ? "border-[#2563EB] bg-[#2563EB] text-white"
                  : "border-[#CBD5E1] bg-white text-[#475569] hover:border-[#2563EB]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        {activePreset ? <p className="text-xs leading-6 text-[#64748B]">{activePreset.note}</p> : null}
      </div>

      <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:grid-cols-3">
        <SliderField
          label="P(A)：事件 A 发生的概率"
          value={Math.round(pA * UNIT)}
          min={10}
          max={9900}
          step={10}
          format={(v) => `${(v / 100).toFixed(1)}%`}
          onChange={(v) => {
            const next = v / UNIT;
            setPA(next);
            setPAB((joint) => clampJoint(next, pB, joint));
          }}
        />
        <SliderField
          label="P(B)：事件 B 发生的概率"
          value={Math.round(pB * UNIT)}
          min={10}
          max={9900}
          step={10}
          format={(v) => `${(v / 100).toFixed(1)}%`}
          onChange={(v) => {
            const next = v / UNIT;
            setPB(next);
            setPAB((joint) => clampJoint(pA, next, joint));
          }}
        />
        <SliderField
          label="P(A∩B)：A 与 B 同时发生的概率"
          value={Math.min(Math.max(Math.round(pAB * UNIT), lowSlider), highSlider)}
          min={lowSlider}
          max={Math.max(highSlider, lowSlider)}
          step={1}
          format={() => `${formatProb(pAB, 5)}`}
          onChange={(v) => setPAB(v / UNIT)}
          hint={`合法范围：${formatProb(result.lowerBound, 4)} ≤ P(A∩B) ≤ ${formatProb(result.upperBound, 4)}（不能超过 P(A)、P(B) 中较小的一个）`}
        />
      </div>

      <button
        type="button"
        onClick={() => setPAB(pA * pB)}
        className="rounded-lg border border-[#2563EB] px-3 py-2 text-sm font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
      >
        把 P(A∩B) 设为 P(A)×P(B)（独立时的取值）
      </button>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[480px] border-collapse text-left text-sm">
          <tbody className="text-[#334155]">
            <tr className="border-b border-[#E2E8F0] bg-white">
              <th className="px-3 py-2 font-medium">P(A)、P(B)</th>
              <td className="px-3 py-2">
                {formatProb(pA, 5)}、{formatProb(pB, 5)}
              </td>
            </tr>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <th className="px-3 py-2 font-medium">P(A)×P(B)（若独立，同时发生的概率）</th>
              <td className="px-3 py-2">{formatProb(result.product, 6)}</td>
            </tr>
            <tr className="border-b border-[#E2E8F0] bg-white">
              <th className="px-3 py-2 font-medium">实际 P(A∩B)</th>
              <td className="px-3 py-2">
                {formatProb(pAB, 6)}
                {ratio !== null ? `（是 P(A)P(B) 的 ${formatProb(ratio, 2)} 倍）` : ""}
              </td>
            </tr>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <th className="px-3 py-2 font-medium">P(A|B) = P(A∩B)÷P(B)，与 P(A) 比较</th>
              <td className="px-3 py-2">
                {result.pAGivenB === null ? "—" : formatProb(result.pAGivenB, 6)}　vs　P(A) = {formatProb(pA, 5)}
              </td>
            </tr>
            <tr className="border-b border-[#E2E8F0] bg-white">
              <th className="px-3 py-2 font-medium">P(B|A) = P(A∩B)÷P(A)，与 P(B) 比较</th>
              <td className="px-3 py-2">
                {result.pBGivenA === null ? "—" : formatProb(result.pBGivenA, 6)}　vs　P(B) = {formatProb(pB, 5)}
              </td>
            </tr>
            <tr className="bg-[#F8FAFC]">
              <th className="px-3 py-2 font-medium">P(A∪B) = P(A)+P(B)−P(A∩B)</th>
              <td className="px-3 py-2">{formatProb(result.union, 6)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        className={`flex gap-2 rounded-xl border p-4 text-sm leading-7 ${
          result.independent
            ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]"
            : "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]"
        }`}
        role="status"
      >
        {result.independent ? (
          <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#16A34A]" />
        ) : (
          <AlertTriangle className="mt-1 h-5 w-5 shrink-0" />
        )}
        <div className="space-y-1">
          <p className="font-semibold">
            {result.independent
              ? "判断：A 与 B 相互独立"
              : "判断：A 与 B 不独立（相互影响）"}
          </p>
          <p>
            {result.independent
              ? `P(A|B) = P(A)，已知 B 发生，A 的概率没有改变；同时 P(A∩B) = P(A)P(B) = ${formatProb(result.product, 6)}。`
              : `P(A|B) = ${result.pAGivenB === null ? "—" : formatProb(result.pAGivenB, 6)} ≠ P(A) = ${formatProb(pA, 5)}，已知 B 发生后，A 的概率改变了；P(A∩B) ≠ P(A)P(B)。`}
          </p>
          {result.mutuallyExclusive ? (
            <p>
              此时 P(A∩B) = 0，A 与 B 互斥。概率都大于 0 的互斥事件一定不独立：已知 A 发生，B 就一定不会发生。
            </p>
          ) : null}
          {!result.independent && !result.mutuallyExclusive ? (
            <p>
              提示：不独立说明两个事件有关联，但不等于其中一个“导致”另一个，可能存在共同原因（例如共用电源）。
            </p>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-3">
        <div className="mx-auto max-w-[360px]">
          <IndependenceMosaic title="当前数值的面积图" pA={pA} pB={pB} pAB={pAB} />
        </div>
        <p className="mt-1 text-center text-xs leading-5 text-[#64748B]">
          概率很小时（如 2%、3%）色块会很窄，请结合上面的数字阅读。
        </p>
      </div>
    </div>
  );
}
