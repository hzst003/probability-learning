"use client";

import { useEffect, useState } from "react";
import { FastForward, Play, RotateCcw, Square } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SliderField } from "../../phase03/components/SliderField";
import {
  bernoulliVariance,
  fmt,
  fmtPercent,
  inspectProducts,
  type InspectionResult,
} from "../utils/random";

const COUNTS = [10, 100, 1000, 10000] as const;
const GRID_CELLS = 400;
const TICK_MS = 40;
const TICKS_PER_RUN = 50;

/** 第 25 课：产品质量检测模拟器 */
export function QualitySimulator() {
  const [percent, setPercent] = useState(95);
  const [n, setN] = useState<number>(100);
  const [inspection, setInspection] = useState<InspectionResult | null>(null);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);

  const p = percent / 100;

  // 动画：每 40 毫秒多检测一批产品，统计数字和图表随之实时增长
  // 检测完成（shown 到达 n）后 active 自动变为 false，定时器随之被清理
  const active = running && shown < n;
  useEffect(() => {
    if (!active) {
      return;
    }
    const step = Math.max(1, Math.ceil(n / TICKS_PER_RUN));
    const timer = window.setInterval(() => {
      setShown((prev) => Math.min(n, prev + step));
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [active, n]);

  function clearResult() {
    setRunning(false);
    setInspection(null);
    setShown(0);
  }

  function start() {
    setInspection(inspectProducts(p, n));
    setShown(0);
    setRunning(true);
  }

  const passed = inspection ? inspection.prefix[shown] : 0;
  const failed = shown - passed;
  const actualRate = shown > 0 ? passed / shown : Number.NaN;
  const gap = shown > 0 ? actualRate - p : Number.NaN;

  const cells = Math.min(n, GRID_CELLS);

  // 实际合格率随检测数量变化的曲线（最多 60 个采样点）
  const trend: { k: number; rate: number }[] = [];
  if (inspection && shown > 0) {
    const points = Math.min(shown, 60);
    let last = 0;
    for (let j = 1; j <= points; j += 1) {
      const k = Math.ceil((shown * j) / points);
      if (k !== last) {
        trend.push({ k, rate: inspection.prefix[k] / k });
        last = k;
      }
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:grid-cols-2">
        <div className="space-y-3">
          <SliderField
            label="第一步：设置产品合格率 p"
            value={percent}
            min={0}
            max={100}
            step={1}
            format={(v) => `${v}%`}
            onChange={(value) => {
              setPercent(value);
              clearResult();
            }}
            hint={`理论上：P(X=1)=${fmt(p, 2)}，P(X=0)=${fmt(1 - p, 2)}`}
          />
          <div className="flex flex-wrap gap-2">
            {[50, 80, 90, 95, 99].map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={percent === preset}
                onClick={() => {
                  setPercent(preset);
                  clearResult();
                }}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  percent === preset
                    ? "border-[#2563EB] bg-[#2563EB] text-white"
                    : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB]"
                }`}
              >
                {preset}%
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-[#475569]">第二步：选择检测产品数量</p>
          <div className="flex flex-wrap gap-2">
            {COUNTS.map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={n === count}
                onClick={() => {
                  setN(count);
                  clearResult();
                }}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  n === count
                    ? "border-[#2563EB] bg-[#2563EB] text-white"
                    : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB]"
                }`}
              >
                {count.toLocaleString("en-US")} 件
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={start}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              <Play className="h-4 w-4" />
              第三步：开始检测
            </button>
            {active ? (
              <>
                <button
                  type="button"
                  onClick={() => setRunning(false)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm font-medium text-[#334155] transition hover:border-[#2563EB]"
                >
                  <Square className="h-4 w-4" />
                  暂停
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShown(n);
                    setRunning(false);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm font-medium text-[#334155] transition hover:border-[#2563EB]"
                >
                  <FastForward className="h-4 w-4" />
                  立即完成
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={clearResult}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm font-medium text-[#334155] transition hover:border-[#2563EB]"
            >
              <RotateCcw className="h-4 w-4" />
              清空
            </button>
          </div>
        </div>
      </div>

      {inspection ? (
        <div className="space-y-4" aria-live="polite">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <p className="text-xs text-[#64748B]">已检测</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#0F172A]">
                {shown.toLocaleString("en-US")} / {n.toLocaleString("en-US")}
              </p>
            </div>
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3">
              <p className="text-xs text-[#166534]">合格（X=1）</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#166534]">{passed.toLocaleString("en-US")}</p>
            </div>
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3">
              <p className="text-xs text-[#991B1B]">不合格（X=0）</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#991B1B]">{failed.toLocaleString("en-US")}</p>
            </div>
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
              <p className="text-xs text-[#1D4ED8]">实际合格率</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#1E3A8A]">{fmtPercent(actualRate, 2)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-2 text-sm font-semibold text-[#0F172A]">
              每件产品的检测结果（绿色=合格，红色=不合格，灰色=还未检测）
              {n > GRID_CELLS ? `，仅显示前 ${GRID_CELLS} 件，统计包含全部已检测产品` : ""}
            </p>
            <div className="flex flex-wrap gap-[3px]" role="img" aria-label={`前 ${cells} 件产品的检测结果`}>
              {Array.from({ length: cells }, (_, i) => {
                const done = i < shown;
                const color = !done ? "bg-[#E2E8F0]" : inspection.results[i] === 1 ? "bg-[#22C55E]" : "bg-[#EF4444]";
                return <span key={i} className={`h-3.5 w-3.5 rounded-[3px] ${color}`} />;
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm leading-7">
              <p className="text-xs text-[#64748B]">理论合格率 p</p>
              <p className="text-lg font-bold tabular-nums text-[#166534]">{fmtPercent(p, 2)}</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm leading-7">
              <p className="text-xs text-[#64748B]">实际合格率</p>
              <p className="text-lg font-bold tabular-nums text-[#1D4ED8]">{fmtPercent(actualRate, 2)}</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm leading-7">
              <p className="text-xs text-[#64748B]">实际 − 理论</p>
              <p className="text-lg font-bold tabular-nums text-[#0F172A]">
                {Number.isFinite(gap) ? `${gap >= 0 ? "+" : "−"}${fmtPercent(Math.abs(gap), 2)}` : "—"}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">
              实际合格率（蓝线）随检测数量逐渐逼近理论合格率（绿色虚线）
            </p>
            <div role="img" aria-label="实际合格率随检测数量变化的折线图" className="w-full">
              <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 640, height: 240 }}>
                <LineChart data={trend} margin={{ top: 12, right: 20, bottom: 22, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    type="number"
                    dataKey="k"
                    domain={[0, n]}
                    tick={{ fontSize: 12, fill: "#475569" }}
                    label={{ value: "已检测数量", position: "insideBottom", offset: -12, fontSize: 12, fill: "#64748B" }}
                  />
                  <YAxis
                    domain={[0, 1]}
                    tick={{ fontSize: 12, fill: "#475569" }}
                    tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
                    width={44}
                  />
                  <Tooltip formatter={(value) => [fmtPercent(Number(value), 2), "实际合格率"]} labelFormatter={(l) => `已检测 ${l} 件`} />
                  <ReferenceLine y={p} stroke="#16A34A" strokeDasharray="6 4" label={{ value: `理论 ${fmtPercent(p, 0)}`, position: "insideTopRight", fontSize: 11, fill: "#166534" }} />
                  <Line type="monotone" dataKey="rate" stroke="#2563EB" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <p className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-sm leading-7 text-[#1E3A8A]">
            期望与方差：理论 E(X)=p={fmt(p, 2)}，D(X)=p(1−p)={fmt(bernoulliVariance(p), 4)}；
            已检测 {shown} 件，实际平均值 {fmt(actualRate, 4)}，实际方差 {fmt(actualRate * (1 - actualRate), 4)}。
            检测的产品越多，实际值越接近理论值。
          </p>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-4 py-8 text-center text-sm text-[#64748B]">
          设置合格率和产品数量，然后点击“开始检测”。
        </p>
      )}
    </div>
  );
}
