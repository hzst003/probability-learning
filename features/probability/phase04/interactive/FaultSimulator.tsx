"use client";

import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { FrequencyBarChart } from "../charts/FrequencyBarChart";
import {
  FAULT_PROBS,
  FAULT_VALUES,
  clamp,
  fmt,
  fmtPercent,
  simulateCounts,
} from "../utils/random";

const PRESETS = [100, 500, 1000] as const;
const MAX_DAYS = 10000;

/** 第 22 课：生产线故障模拟器 */
export function FaultSimulator() {
  const [days, setDays] = useState<number>(100);
  const [draft, setDraft] = useState("100");
  const [counts, setCounts] = useState<number[] | null>(null);
  const [simulatedDays, setSimulatedDays] = useState(0);

  const total = counts ? counts.reduce((a, b) => a + b, 0) : 0;
  const mean = counts && total > 0 ? counts.reduce((acc, c, k) => acc + c * k, 0) / total : Number.NaN;
  const theoryMean = FAULT_PROBS.reduce((acc, p, k) => acc + p * k, 0);

  function chooseDays(value: number) {
    const safe = Math.floor(clamp(value, 1, MAX_DAYS));
    setDays(safe);
    setDraft(String(safe));
  }

  function run() {
    setCounts(simulateCounts(FAULT_PROBS, days));
    setSimulatedDays(days);
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <p className="text-sm font-semibold text-[#0F172A]">第一步：设置模拟的生产天数</p>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={days === preset}
              onClick={() => chooseDays(preset)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                days === preset
                  ? "border-[#2563EB] bg-[#2563EB] text-white"
                  : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB]"
              }`}
            >
              {preset} 天
            </button>
          ))}
          <label className="ml-1 flex items-center gap-2 text-sm text-[#475569]">
            自定义：
            <input
              type="number"
              min={1}
              max={MAX_DAYS}
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                const parsed = Number(event.target.value);
                if (event.target.value.trim() !== "" && Number.isFinite(parsed)) {
                  setDays(Math.floor(clamp(parsed, 1, MAX_DAYS)));
                }
              }}
              onBlur={() => setDraft(String(days))}
              className="w-24 rounded-md border border-[#CBD5E1] px-2 py-1 text-right text-sm tabular-nums focus:border-[#2563EB] focus:outline-none"
              aria-label="自定义模拟天数（1 到 10000）"
            />
            天
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={run}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            <Play className="h-4 w-4" />
            第二步：开始模拟 {days} 天
          </button>
          <button
            type="button"
            onClick={() => {
              setCounts(null);
              setSimulatedDays(0);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#334155] transition hover:border-[#2563EB] hover:text-[#2563EB]"
          >
            <RotateCcw className="h-4 w-4" />
            清空结果
          </button>
        </div>
      </div>

      {counts ? (
        <div className="space-y-4" aria-live="polite">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">
              模拟 {simulatedDays} 天：不同故障次数出现的频率（蓝）与理论概率（绿）
            </p>
            <FrequencyBarChart
              data={FAULT_VALUES.map((k) => ({
                label: `${k} 次`,
                actual: total > 0 ? counts[k] / total : 0,
                theory: FAULT_PROBS[k],
              }))}
              xTitle="一天的故障次数 X"
              ariaLabel="故障次数频率柱状图"
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
            <table className="w-full min-w-[460px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#EFF6FF] text-[#1D4ED8]">
                  <th className="px-3 py-2 font-semibold">故障次数 X</th>
                  <th className="px-3 py-2 font-semibold">出现天数</th>
                  <th className="px-3 py-2 font-semibold">实际频率</th>
                  <th className="px-3 py-2 font-semibold">理论概率</th>
                </tr>
              </thead>
              <tbody>
                {FAULT_VALUES.map((k) => (
                  <tr key={k} className={k % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}>
                    <th scope="row" className="border-t border-[#E2E8F0] px-3 py-2 font-medium">
                      {k} 次
                    </th>
                    <td className="border-t border-[#E2E8F0] px-3 py-2 tabular-nums">{counts[k]}</td>
                    <td className="border-t border-[#E2E8F0] px-3 py-2 tabular-nums">
                      {fmtPercent(total > 0 ? counts[k] / total : 0, 1)}
                    </td>
                    <td className="border-t border-[#E2E8F0] px-3 py-2 tabular-nums text-[#166534]">
                      {fmtPercent(FAULT_PROBS[k], 1)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#F1F5F9] font-semibold">
                  <th scope="row" className="border-t border-[#CBD5E1] px-3 py-2">合计</th>
                  <td className="border-t border-[#CBD5E1] px-3 py-2 tabular-nums">{total}</td>
                  <td className="border-t border-[#CBD5E1] px-3 py-2">100.0%</td>
                  <td className="border-t border-[#CBD5E1] px-3 py-2">100.0%</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-sm leading-7 text-[#1E3A8A]">
            平均每天故障 {fmt(mean, 3)} 次（理论平均 {fmt(theoryMean, 3)} 次）。模拟的天数越多，蓝色频率就越接近绿色的理论概率；
            天数较少时，结果会明显“抖动”。
          </p>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-4 py-8 text-center text-sm text-[#64748B]">
          点击“开始模拟”，电脑会为每一天随机产生一个故障次数。
        </p>
      )}
      <p className="text-xs leading-6 text-[#64748B]">
        模拟假设（理论概率）：P(X=0, 1, 2, 3, 4, 5) = 0.30, 0.35, 0.20, 0.10, 0.04, 0.01，合计 1。
      </p>
    </div>
  );
}
