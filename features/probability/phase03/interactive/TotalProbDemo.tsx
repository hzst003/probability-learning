"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { SliderField } from "../components/SliderField";
import {
  formatPercent,
  formatProb,
  totalProbability,
  type ProductionLine,
} from "../utils/probability";
import { LineBarChart } from "../visuals/LineBarChart";
import { ProductionLineTree } from "../visuals/ProductionLineTree";

/**
 * 内部全部使用整数：占比用“百分点”（0—100），不合格率用“千分点”（0—200，即 0%—20%，步长 0.1%），
 * 这样不会产生浮点累积误差，再统一换算为 0—1 的概率。
 */
const DEFAULT = { shareA: 50, shareB: 30, rateA: 20, rateB: 30, rateC: 50 };

export function TotalProbDemo() {
  const [shareA, setShareA] = useState(DEFAULT.shareA);
  const [shareB, setShareB] = useState(DEFAULT.shareB);
  const [rateA, setRateA] = useState(DEFAULT.rateA);
  const [rateB, setRateB] = useState(DEFAULT.rateB);
  const [rateC, setRateC] = useState(DEFAULT.rateC);

  const safeShareB = Math.min(shareB, 100 - shareA);
  const shareC = 100 - shareA - safeShareB;

  const lines: ProductionLine[] = [
    { name: "A 线", share: shareA / 100, rate: rateA / 1000 },
    { name: "B 线", share: safeShareB / 100, rate: rateB / 1000 },
    { name: "C 线", share: shareC / 100, rate: rateC / 1000 },
  ];
  const result = totalProbability(lines);
  const zeroShare = lines.filter((line) => line.share === 0).map((line) => line.name);

  const simpleAverage = (lines[0].rate + lines[1].rate + lines[2].rate) / 3;
  const minRate = Math.min(...lines.filter((l) => l.share > 0).map((l) => l.rate));
  const maxRate = Math.max(...lines.filter((l) => l.share > 0).map((l) => l.rate));

  function reset() {
    setShareA(DEFAULT.shareA);
    setShareB(DEFAULT.shareB);
    setRateA(DEFAULT.rateA);
    setRateB(DEFAULT.rateB);
    setRateC(DEFAULT.rateC);
  }

  const isDefault =
    shareA === DEFAULT.shareA &&
    safeShareB === DEFAULT.shareB &&
    rateA === DEFAULT.rateA &&
    rateB === DEFAULT.rateB &&
    rateC === DEFAULT.rateC;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <p className="text-sm font-semibold text-[#0F172A]">产量占比（三条线之和始终等于 100%）</p>
          <SliderField
            label="A 线占比"
            value={shareA}
            min={0}
            max={100}
            step={1}
            format={(v) => `${v}%`}
            onChange={(v) => {
              setShareA(v);
              setShareB((b) => Math.min(b, 100 - v));
            }}
          />
          <SliderField
            label="B 线占比"
            value={safeShareB}
            min={0}
            max={100 - shareA}
            step={1}
            format={(v) => `${v}%`}
            onChange={setShareB}
          />
          <p className="flex items-baseline justify-between text-sm">
            <span className="text-[#475569]">C 线占比（自动 = 100% − A − B）</span>
            <span className="font-semibold tabular-nums text-[#1D4ED8]">{shareC}%</span>
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <p className="text-sm font-semibold text-[#0F172A]">各条线的不合格率</p>
          {[
            { label: "A 线不合格率", value: rateA, set: setRateA },
            { label: "B 线不合格率", value: rateB, set: setRateB },
            { label: "C 线不合格率", value: rateC, set: setRateC },
          ].map((item) => (
            <SliderField
              key={item.label}
              label={item.label}
              value={item.value}
              min={0}
              max={200}
              step={1}
              format={(v) => `${(v / 10).toFixed(1)}%`}
              onChange={item.set}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={reset}
        disabled={isDefault}
        className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#475569] transition hover:border-[#2563EB] disabled:opacity-40"
      >
        <RotateCcw className="h-4 w-4" />
        恢复课程数据（50% / 30% / 20%，2% / 3% / 5%）
      </button>

      <div className="space-y-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm leading-7 text-[#14532D]" role="status">
        <p className="font-semibold">实时计算：P(B) = Σ P(Aᵢ) P(B|Aᵢ)</p>
        <p>
          P(B) = {formatProb(lines[0].share, 3)}×{formatProb(lines[0].rate, 3)} + {formatProb(lines[1].share, 3)}×
          {formatProb(lines[1].rate, 3)} + {formatProb(lines[2].share, 3)}×{formatProb(lines[2].rate, 3)}
        </p>
        <p>
          = {result.contributions.map((c) => formatProb(c, 5)).join(" + ")} ={" "}
          <span className="text-lg font-bold text-[#166534]">{formatProb(result.total, 5)}</span>（
          {formatPercent(result.total, 3)}）
        </p>
        <p>
          完备事件组检查：占比之和 = {formatProb(result.shareSum, 4)}，
          {result.valid ? "等于 1，分组有效。" : "不等于 1，分组无效。"}
        </p>
        {zeroShare.length > 0 ? (
          <p className="text-[#9A3412]">
            提示：{zeroShare.join("、")}占比为 0，没有产品，贡献为 0；严格地说，完备事件组中每个事件的概率应该大于 0。
          </p>
        ) : (
          <p>
            整体不合格率介于各线不合格率的最小值 {formatPercent(minRate, 1)} 与最大值 {formatPercent(maxRate, 1)} 之间
            （加权平均的性质）。
          </p>
        )}
        <p>
          对比：简单平均 {formatPercent(simpleAverage, 2)}，与全概率结果{" "}
          {Math.abs(simpleAverage - result.total) < 1e-12 ? "相同（因为三条线产量占比或不合格率恰好使两者一致）。" : "不同，说明不能忽略产量占比。"}
        </p>
      </div>

      <div className="space-y-4">
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-2">
          <ProductionLineTree lines={lines} />
        </div>
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-2">
          <LineBarChart lines={lines} />
        </div>
      </div>
    </div>
  );
}
