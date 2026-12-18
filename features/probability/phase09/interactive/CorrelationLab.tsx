"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { clamp, fmt, fmtSigned, randomSeed } from "../../phase08/utils/stats";
import { PairScatter } from "../charts/PairScatter";
import { CellInput } from "../components/CellInput";
import {
  type ProductionPreset,
  describeCorrelation,
  generateProductionData,
  leastSquaresLine,
  pairStats,
} from "../utils/moments";

export const OUTPUT_A = [480, 500, 520, 490, 510, 470, 530, 500];
export const OUTPUT_B = [462, 478, 500, 470, 492, 455, 510, 481];
const MAX_DAYS = 30;
const MAX_OUTPUT = 5000;
const PRESET_LABELS: { id: ProductionPreset; label: string }[] = [
  { id: "strongPositive", label: "强正相关" },
  { id: "weakPositive", label: "弱正相关" },
  { id: "strongNegative", label: "强负相关" },
  { id: "nearZero", label: "接近零线性相关" },
];

/** 第 49 课：两台设备产量相关性分析 */
export function CorrelationLab() {
  const [xs, setXs] = useState<number[]>(OUTPUT_A);
  const [ys, setYs] = useState<number[]>(OUTPUT_B);
  const [selected, setSelected] = useState<number | null>(null);
  const [mode, setMode] = useState<string>("第 49 课示例数据");

  const stats = useMemo(() => pairStats(xs, ys), [xs, ys]);
  const line = useMemo(() => leastSquaresLine(xs, ys), [xs, ys]);
  const rho = stats.correlation;
  const info = describeCorrelation(rho);

  function edit(which: "x" | "y", index: number, value: number) {
    (which === "x" ? setXs : setYs)((prev) => prev.map((v, i) => (i === index ? clamp(Math.round(value), 0, MAX_OUTPUT) : v)));
    setMode("自定义数据");
  }

  function applyPreset(preset: ProductionPreset, seed: number) {
    const count = xs.length >= 5 ? xs.length : 12;
    const data = generateProductionData(preset, count, seed);
    setXs(data.xs);
    setYs(data.ys);
    setSelected(null);
    setMode(PRESET_LABELS.find((p) => p.id === preset)?.label ?? "预设");
  }

  function addDay() {
    if (xs.length >= MAX_DAYS) {
      return;
    }
    setXs((prev) => [...prev, Math.round(stats.meanX)]);
    setYs((prev) => [...prev, Math.round(stats.meanY)]);
    setSelected(xs.length);
    setMode("自定义数据");
  }

  function removeDay(index: number) {
    if (xs.length <= 1) {
      return;
    }
    setXs((prev) => prev.filter((_, i) => i !== index));
    setYs((prev) => prev.filter((_, i) => i !== index));
    setSelected(null);
    setMode("自定义数据");
  }

  function move(index: number, x: number, y: number) {
    setXs((prev) => prev.map((v, i) => (i === index ? clamp(Math.round(x), 0, MAX_OUTPUT) : v)));
    setYs((prev) => prev.map((v, i) => (i === index ? clamp(Math.round(y), 0, MAX_OUTPUT) : v)));
    setMode("自定义数据");
  }

  function reset() {
    setXs(OUTPUT_A);
    setYs(OUTPUT_B);
    setSelected(null);
    setMode("第 49 课示例数据");
  }

  const rhoText = rho === null ? "无法计算" : fmt(rho, 3);
  let warning: string | null = null;
  if (stats.n < 2) {
    warning = "只有不到 2 天的数据：无法计算协方差、相关系数和回归直线，请至少保留 2 天数据。";
  } else if (rho === null) {
    warning = "至少有一台设备的产量在所有天都完全相同（标准差为 0）：分母为 0，相关系数没有定义（不是 0）。请让它的产量有所变化。";
  } else if (stats.n < 5) {
    warning = `目前只有 ${stats.n} 天数据，相关系数很不稳定，少量数据就可能得到很强的相关假象，请增加观察天数。`;
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#0F172A]">切换数据类型（程序按目标相关程度生成数据，页面显示的 ρ 永远由数据重新计算）</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="预设数据">
          {PRESET_LABELS.map((preset) => (
            <Chip key={preset.id} active={mode === preset.label} onClick={() => applyPreset(preset.id, 2026)}>
              {preset.label}
            </Chip>
          ))}
          <ActionButton
            onClick={() => {
              const current = PRESET_LABELS.find((p) => p.label === mode)?.id ?? "strongPositive";
              applyPreset(current, randomSeed());
            }}
          >
            <Shuffle className="h-4 w-4" />
            换一组同类数据
          </ActionButton>
          <ActionButton onClick={addDay} disabled={xs.length >= MAX_DAYS}>
            <Plus className="h-4 w-4" />
            增加一天
          </ActionButton>
          <ActionButton onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            恢复示例数据
          </ActionButton>
        </div>
        <p className="text-xs leading-5 text-[#64748B]">
          当前数据：{mode}（{stats.n} 天）。可以在表格里直接修改产量，也可以直接拖动散点图里的点（或选中后用方向键移动）；试试把一个点拖到很远的位置，看看离群点如何改变相关系数。
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="设备 A 平均产量 x̄" tone="blue" value={`${fmt(stats.meanX, 2)} 件`} hint="每天" />
        <StatCard label="设备 B 平均产量 ȳ" tone="blue" value={`${fmt(stats.meanY, 2)} 件`} hint="每天" />
        <StatCard label="设备 A 标准差 σ_X" tone="orange" value={stats.sdX === null ? "—" : `${fmt(stats.sdX, 3)} 件`} hint={stats.varX === null ? undefined : `方差 ${fmt(stats.varX, 2)} 件²`} />
        <StatCard label="设备 B 标准差 σ_Y" tone="orange" value={stats.sdY === null ? "—" : `${fmt(stats.sdY, 3)} 件`} hint={stats.varY === null ? undefined : `方差 ${fmt(stats.varY, 2)} 件²`} />
        <StatCard label="协方差 Cov(X,Y)" tone={stats.covPopulation === null ? "slate" : stats.covPopulation > 1e-9 ? "green" : stats.covPopulation < -1e-9 ? "red" : "blue"} value={stats.covPopulation === null ? "—" : `${fmt(stats.covPopulation, 3)} 件²`} hint="总体协方差（÷N）" />
        <StatCard
          label="皮尔逊相关系数 ρ"
          tone={rho === null ? "orange" : rho > 0.2 ? "green" : rho < -0.2 ? "red" : "blue"}
          value={rhoText}
          hint={rho === null ? "没有定义" : `范围 [−1, 1]：${info.label}`}
        />
        <StatCard label="决定系数 ρ²" tone="slate" value={rho === null ? "—" : fmt(rho * rho, 3)} hint="回归直线能解释的波动比例" />
        <StatCard
          label="回归直线"
          tone="slate"
          value={line ? `ŷ = ${fmt(line.intercept, 2)} ${line.slope >= 0 ? "+" : "−"} ${fmt(Math.abs(line.slope), 3)}x` : "无法画出"}
          hint={line ? `斜率 ${fmtSigned(line.slope, 3)}：A 每多 1 件，B 平均变化 ${fmtSigned(line.slope, 2)} 件` : "需要 ≥2 天且 A 的产量有变化"}
        />
      </div>

      {warning ? <Notice tone="orange">{warning}</Notice> : null}
      {rho !== null ? (
        <Notice tone={info.tone}>
          当前 ρ = {fmt(rho, 3)}：{info.label}。这只说明两台设备的产量“一起变化”的线性程度，并不能证明设备 A 导致了设备 B 的变化；可能还有工作时间、原材料供应、订单数量等第三个因素。
        </Notice>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">散点图：横轴设备 A 产量，纵轴设备 B 产量（可拖动点）</p>
          <PairScatter
            xs={xs}
            ys={ys}
            xLabel="设备 A 产量（件/天）"
            yLabel="设备 B 产量（件/天）"
            digits={0}
            showMeans
            showRegression
            showIndex
            selected={selected}
            onSelect={(i) => setSelected(i)}
            onMove={move}
            step={{ x: 1, y: 1 }}
            height={420}
            pointRadius={6.5}
            badge={rho === null ? "ρ 无法计算" : `ρ = ${fmt(rho, 3)}`}
            ariaLabel="设备 A 与设备 B 产量散点图，含最小二乘回归直线与相关系数"
          />
          <p className="text-xs leading-5 text-[#64748B]">黑色实线：最小二乘回归直线；橙色虚线：两台设备的平均产量。数字是观察日期。</p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">数据表格（可编辑）</p>
          <div className="max-h-[470px] overflow-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full min-w-[300px] text-right text-sm tabular-nums">
              <thead className="sticky top-0 bg-[#EFF6FF] text-[#1D4ED8]">
                <tr>
                  <th className="px-2 py-2 text-left">日期</th>
                  <th className="px-2 py-2">设备 A（件）</th>
                  <th className="px-2 py-2">设备 B（件）</th>
                  <th className="px-2 py-2" aria-label="删除" />
                </tr>
              </thead>
              <tbody>
                {xs.map((x, i) => {
                  const active = selected === i;
                  return (
                    <tr
                      key={i}
                      onClick={() => setSelected(active ? null : i)}
                      className={`cursor-pointer border-t border-[#F1F5F9] ${active ? "bg-[#DBEAFE] ring-2 ring-inset ring-[#2563EB]" : i % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}`}
                    >
                      <td className="px-2 py-1 text-left">第 {i + 1} 天</td>
                      <td className="px-2 py-1">
                        <CellInput value={x} min={0} max={MAX_OUTPUT} integer ariaLabel={`第 ${i + 1} 天设备 A 产量`} onCommit={(v) => edit("x", i, v)} />
                      </td>
                      <td className="px-2 py-1">
                        <CellInput value={ys[i]} min={0} max={MAX_OUTPUT} integer ariaLabel={`第 ${i + 1} 天设备 B 产量`} onCommit={(v) => edit("y", i, v)} />
                      </td>
                      <td className="px-2 py-1">
                        <button
                          type="button"
                          aria-label={`删除第 ${i + 1} 天`}
                          disabled={xs.length <= 1}
                          onClick={(event) => {
                            event.stopPropagation();
                            removeDay(i);
                          }}
                          className="rounded-md p-1 text-[#64748B] transition hover:bg-[#FEE2E2] hover:text-[#DC2626] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-5 text-[#64748B]">
            计算过程：ρ = Cov(X,Y) ÷ (σ_X σ_Y)
            {stats.covPopulation !== null && stats.sdX !== null && stats.sdY !== null
              ? ` = ${fmt(stats.covPopulation, 3)} ÷ (${fmt(stats.sdX, 3)} × ${fmt(stats.sdY, 3)}) = ${rhoText}`
              : "（数据不足，无法代入）"}
            。
          </p>
        </div>
      </div>
    </div>
  );
}
