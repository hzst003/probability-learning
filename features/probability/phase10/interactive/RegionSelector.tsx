"use client";

import { useMemo, useState } from "react";
import { SliderField } from "../../phase03/components/SliderField";
import { Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { RegionPlane, StepCdfChart } from "../charts/RegionCharts";
import {
  PROB_TOL,
  SALES_JOINT_POINTS,
  THRESHOLD_PRESETS,
  calculateJointDistributionFunction,
  fmtP,
  fmtPct,
  sumExpression,
} from "../utils/joint";

const X_TICKS = [0, 5, 10, 15, 20];
const Y_TICKS = [0, 5, 10, 15, 20, 25];

function names(list: { label: string }[]): string {
  return list.length === 0 ? "（没有）" : list.map((pt) => pt.label).join("、");
}

/** 第 53 课：二维概率区域选择器 */
export function RegionSelector() {
  const [xLimit, setXLimit] = useState(10);
  const [yLimit, setYLimit] = useState(20);

  const points = SALES_JOINT_POINTS;
  const cdf = useMemo(() => calculateJointDistributionFunction(points, xLimit, yLimit), [points, xLimit, yLimit]);

  const xCurve = useMemo(
    () => Array.from({ length: 21 }, (_, t) => ({ t, f: calculateJointDistributionFunction(points, t, yLimit).value })),
    [points, yLimit],
  );
  const yCurve = useMemo(
    () => Array.from({ length: 26 }, (_, t) => ({ t, f: calculateJointDistributionFunction(points, xLimit, t).value })),
    [points, xLimit],
  );

  const activePreset = THRESHOLD_PRESETS.find((p) => p.x === xLimit && p.y === yLimit);
  const bothText = cdf.both.length > 0 ? `${sumExpression(cdf.both.map((pt) => pt.p))} = ${fmtP(cdf.value)}` : "没有满足条件的结果，F = 0";

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[#0F172A]">预设区域：</span>
          {THRESHOLD_PRESETS.map((preset) => (
            <Chip
              key={preset.id}
              active={activePreset?.id === preset.id}
              onClick={() => {
                setXLimit(preset.x);
                setYLimit(preset.y);
              }}
            >
              {preset.label}
            </Chip>
          ))}
        </div>
        {activePreset ? <p className="text-xs text-[#64748B]">{activePreset.note}</p> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <SliderField label="X 的上限 x（商品 A 销量不超过）" value={xLimit} min={0} max={20} step={1} format={(v) => `${v} 件`} onChange={setXLimit} />
          <SliderField label="Y 的上限 y（商品 B 销量不超过）" value={yLimit} min={0} max={25} step={1} format={(v) => `${v} 件`} onChange={setYLimit} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="当前 X 阈值 x" value={xLimit} tone="orange" />
        <StatCard label="当前 Y 阈值 y" value={yLimit} tone="orange" />
        <StatCard label={`单独 X ≤ ${xLimit} 的概率`} value={fmtP(cdf.xOnlyProbability)} hint={`结果：${names(cdf.xOnly)}`} />
        <StatCard label={`单独 Y ≤ ${yLimit} 的概率`} value={fmtP(cdf.yOnlyProbability)} hint={`结果：${names(cdf.yOnly)}`} />
      </div>

      <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-4">
        <p className="text-sm font-semibold text-[#9A3412]">联合分布函数值</p>
        <p className="mt-1 text-xl font-bold tabular-nums text-[#9A3412]">
          F({xLimit}, {yLimit}) = P(X≤{xLimit}, Y≤{yLimit}) = {fmtP(cdf.value)}（{fmtPct(cdf.value)}）
        </p>
        <p className="mt-1 text-sm leading-7 text-[#7C2D12]">
          同时满足两个条件的结果：{names(cdf.both)}。计算：{bothText}
        </p>
        {cdf.both.length < cdf.xOnly.length || cdf.both.length < cdf.yOnly.length ? (
          <p className="mt-1 text-sm leading-7 text-[#7C2D12]">
            注意：只满足其中一个条件的结果不能算进去，所以 F({xLimit}, {yLimit}) = {fmtP(cdf.value)} 不大于 {fmtP(cdf.xOnlyProbability)}（只看 X）和 {fmtP(cdf.yOnlyProbability)}（只看 Y）。
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 1：二维散点图与选中区域（橙色 = X≤x 且 Y≤y）</h4>
          <RegionPlane
            points={points}
            xLimit={xLimit}
            yLimit={yLimit}
            xDomain={[0, 20]}
            yDomain={[0, 25]}
            xTicks={X_TICKS}
            yTicks={Y_TICKS}
            ariaLabel="离散联合分布二维散点图与阈值区域"
          />
        </div>
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="mb-2 text-sm font-semibold text-[#0F172A]">图 2：逐个结果检查</h4>
          <table className="w-full min-w-[360px] text-left text-sm">
            <thead>
              <tr className="bg-[#EFF6FF] text-[#1D4ED8]">
                <th className="px-2 py-1.5">结果</th>
                <th className="px-2 py-1.5">(X, Y)</th>
                <th className="px-2 py-1.5">概率</th>
                <th className="px-2 py-1.5">X≤{xLimit}</th>
                <th className="px-2 py-1.5">Y≤{yLimit}</th>
                <th className="px-2 py-1.5">同时满足</th>
              </tr>
            </thead>
            <tbody>
              {points.map((pt) => {
                const okX = pt.x <= xLimit + PROB_TOL;
                const okY = pt.y <= yLimit + PROB_TOL;
                const both = okX && okY;
                return (
                  <tr key={pt.label} className={both ? "bg-[#FFF7ED] font-semibold" : ""}>
                    <td className="px-2 py-1.5">{pt.label}</td>
                    <td className="px-2 py-1.5 tabular-nums">
                      ({pt.x}, {pt.y})
                    </td>
                    <td className="px-2 py-1.5 tabular-nums">{fmtP(pt.p)}</td>
                    <td className="px-2 py-1.5">{okX ? "是" : "否"}</td>
                    <td className="px-2 py-1.5">{okY ? "是" : "否"}</td>
                    <td className={`px-2 py-1.5 ${both ? "text-[#C2410C]" : "text-[#94A3B8]"}`}>{both ? "计入 F" : "不计入"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 3：固定 y = {yLimit}，F(x, {yLimit}) 随 x 的变化</h4>
          <StepCdfChart
            data={xCurve}
            at={xLimit}
            value={cdf.value}
            xTitle="X 的上限 x（件）"
            yTitle={`F(x, ${yLimit})`}
            lineName={`F(x, ${yLimit})`}
            xTicks={X_TICKS}
            ariaLabel="联合分布函数关于 x 的阶梯图"
          />
        </div>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <h4 className="text-sm font-semibold text-[#0F172A]">图 4：固定 x = {xLimit}，F({xLimit}, y) 随 y 的变化</h4>
          <StepCdfChart
            data={yCurve}
            at={yLimit}
            value={cdf.value}
            xTitle="Y 的上限 y（件）"
            yTitle={`F(${xLimit}, y)`}
            lineName={`F(${xLimit}, y)`}
            color="#0EA5E9"
            xTicks={Y_TICKS}
            ariaLabel="联合分布函数关于 y 的阶梯图"
          />
        </div>
      </div>

      <Notice>
        这里的 6 个点是离散的“可能结果”，每个点都有自己的概率；F(x, y) 是把区域内所有点的概率加起来，所以随着阈值增大呈阶梯式上升，最大为 1。它不是连续的密度曲面。
      </Notice>
    </div>
  );
}
