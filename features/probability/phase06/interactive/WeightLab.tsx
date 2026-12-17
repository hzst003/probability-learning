"use client";

import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { SliderField } from "../../phase03/components/SliderField";
import { ActionButton, Notice, StatCard } from "../../phase05/interactive/ui";
import { HistogramChart } from "../charts/HistogramChart";
import { ScatterStrip } from "../charts/ScatterStrip";
import {
  STANDARD_WEIGHT,
  countInRange,
  createSeededRng,
  fnum,
  generateWeights,
  histogram,
  summarize,
} from "../utils/continuous";

const COUNT = 100;
const BINS = 14;
const BANDS = [0.25, 0.5, 1, 2] as const;

/** 第 31 课：产品重量实验室——随机生成 100 件产品的重量，用散点图和直方图观察 */
export function WeightLab() {
  const [halfRange, setHalfRange] = useState(1);
  const [tolerance, setTolerance] = useState(1);
  // 首屏使用固定种子（渲染必须是确定性的）；点击按钮时才换成随机种子
  const [seed, setSeed] = useState(20260516);

  const weights = useMemo(
    () => generateWeights(COUNT, STANDARD_WEIGHT, halfRange, createSeededRng(seed)),
    [halfRange, seed],
  );
  const stats = useMemo(() => summarize(weights), [weights]);
  const bins = useMemo(
    () => histogram(weights, STANDARD_WEIGHT - halfRange, STANDARD_WEIGHT + halfRange, BINS),
    [weights, halfRange],
  );

  const lo = STANDARD_WEIGHT - tolerance;
  const hi = STANDARD_WEIGHT + tolerance;
  const inside = countInRange(weights, lo, hi);
  const outside = weights.length - inside;
  const exact = weights.filter((w) => w === STANDARD_WEIGHT).length;
  const distinct = new Set(weights).size;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:grid-cols-2">
        <div className="space-y-3">
          <p className="text-sm text-[#475569]">
            标准重量：<span className="font-semibold text-[#0F172A]">{STANDARD_WEIGHT} 克</span>（固定）
          </p>
          <SliderField
            label="重量波动范围（标准重量 ± 多少克）"
            value={halfRange}
            min={0.2}
            max={3}
            step={0.1}
            format={(v) => `± ${v.toFixed(1)} 克`}
            onChange={setHalfRange}
            hint="波动范围越大，产品之间的重量差别越大。大部分产品仍然靠近 500 克。"
          />
          <SliderField
            label="合格范围（标准重量 ± 多少克）"
            value={tolerance}
            min={0.1}
            max={3}
            step={0.1}
            format={(v) => `${(STANDARD_WEIGHT - v).toFixed(1)} ~ ${(STANDARD_WEIGHT + v).toFixed(1)} 克`}
            onChange={setTolerance}
          />
        </div>
        <div className="flex flex-col justify-between gap-3">
          <p className="text-sm leading-7 text-[#475569]">
            每次点击“重新生成”，都会随机生成 {COUNT} 件产品的实际重量。拖动滑块时，同一批产品会随波动范围一起变化。
          </p>
          <ActionButton variant="primary" onClick={() => setSeed(Math.floor(Math.random() * 4294967295))}>
            <RefreshCw className="h-4 w-4" />
            重新生成 {COUNT} 件产品
          </ActionButton>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="最小值" value={`${fnum(stats.min, 3)} 克`} tone="blue" />
        <StatCard label="最大值" value={`${fnum(stats.max, 3)} 克`} tone="blue" />
        <StatCard label="平均值" value={`${fnum(stats.mean, 3)} 克`} tone="green" />
        <StatCard label="极差（最大 − 最小）" value={`${fnum(stats.max - stats.min, 3)} 克`} tone="slate" />
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-[#0F172A]">散点图：每个点是一件产品</h4>
        <ScatterStrip
          values={weights}
          center={STANDARD_WEIGHT}
          halfRange={halfRange}
          band={[lo, hi]}
          ariaLabel={`${COUNT} 件产品的重量散点图`}
        />
        <p className="text-xs leading-6 text-[#64748B]">绿色带是合格范围；红点表示重量超出合格范围的产品。</p>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-[#0F172A]">直方图：各重量区间里有多少件产品</h4>
        <HistogramChart
          bins={bins}
          mode="count"
          highlight={[lo, hi]}
          xTitle="重量（克，组中心）"
          ariaLabel="产品重量直方图"
        />
        <p className="text-xs leading-6 text-[#64748B]">深蓝色的柱子位于合格范围内。中间高、两边低：重量越偏离 500 克，产品越少。</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
          <h4 className="text-sm font-semibold text-[#1D4ED8]">
            重量在 {fnum(lo, 1)} ~ {fnum(hi, 1)} 克之间的数量
          </h4>
          <p className="text-sm leading-7 text-[#1E3A8A]">
            合格：<span className="font-bold text-[#166534]">{inside}</span> 件；不合格：
            <span className="font-bold text-[#991B1B]">{outside}</span> 件；本批频率{" "}
            <span className="font-bold">{((inside / COUNT) * 100).toFixed(0)}%</span>。
          </p>
          <table className="w-full text-left text-sm text-[#1E3A8A]">
            <thead>
              <tr className="border-b border-[#BFDBFE] text-xs text-[#1D4ED8]">
                <th className="py-1 font-medium">区间（克）</th>
                <th className="py-1 text-right font-medium">产品数量</th>
              </tr>
            </thead>
            <tbody>
              {BANDS.map((band) => (
                <tr key={band} className="border-b border-[#DBEAFE] last:border-0">
                  <td className="py-1 tabular-nums">
                    {(STANDARD_WEIGHT - band).toFixed(2)} ~ {(STANDARD_WEIGHT + band).toFixed(2)}
                  </td>
                  <td className="py-1 text-right tabular-nums">{countInRange(weights, STANDARD_WEIGHT - band, STANDARD_WEIGHT + band)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
          <h4 className="text-sm font-semibold text-[#166534]">一个精确的重量：恰好 500 克？</h4>
          <p className="text-sm leading-7 text-[#166534]">
            这 {COUNT} 件产品中，重量恰好等于 500.000000 克的有 <span className="text-xl font-bold">{exact}</span> 件；
            {COUNT} 个重量互不相同的有 <span className="font-bold">{distinct}</span> 个。
          </p>
          <Notice tone="green">
            <RichText text="连续型随机变量的取值可以精细到无穷多位小数，任何一个精确的数值几乎不可能被“恰好撞上”，所以 $P(X=500)=0$；有意义的是区间概率。" />
          </Notice>
        </div>
      </div>
    </div>
  );
}
