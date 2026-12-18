"use client";

import { useMemo, useState } from "react";
import { FAULT_PROBS, FAULT_VALUES } from "../../phase04/utils/random";
import { DistChart } from "../../phase05/charts/DistChart";
import { Chip, Notice } from "../../phase05/interactive/ui";
import { SliderField } from "../../phase03/components/SliderField";
import { DensityChart } from "../charts/DensityChart";
import { areaBetween, fnum, fpct, makeDensity } from "../utils/continuous";

const WIDTHS = [1, 0.2, 0.05, 0.01, 0.001, 0] as const;

/** 离散型 vs 连续型：左边是一根根独立的概率柱，右边是连续的密度曲线 */
export function DiscreteContinuousCompare() {
  const [k, setK] = useState(1);
  const [x, setX] = useState(500);
  const [w, setW] = useState<number>(0.2);
  const model = useMemo(() => makeDensity({ kind: "bell", mu: 500, sigma: 0.5 }), []);
  const lo = x - w / 2;
  const hi = x + w / 2;
  const prob = areaBetween(model, lo, hi);
  const labels = FAULT_VALUES.map((v) => String(v));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="min-w-0 space-y-3 rounded-xl border border-[#BFDBFE] bg-[#F8FBFF] p-3">
        <h4 className="text-sm font-semibold text-[#1D4ED8]">离散型：一天出现的故障次数 X</h4>
        <DistChart
          labels={labels}
          theory={[...FAULT_PROBS]}
          selectedIndex={k}
          onSelect={setK}
          showValues
          height={230}
          xTitle="故障次数 k（只能取 0, 1, 2, …）"
          ariaLabel="离散型随机变量：每一个取值对应一根概率柱"
        />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="选择故障次数">
          {FAULT_VALUES.map((v) => (
            <Chip key={v} active={k === v} onClick={() => setK(v)}>
              X={v}
            </Chip>
          ))}
        </div>
        <Notice tone="blue">
          P(X={k}) = <span className="font-bold">{fnum(FAULT_PROBS[k] ?? 0, 2)}</span>：每个取值都有自己的概率，把所有概率柱加起来等于 1。
        </Notice>
      </section>

      <section className="min-w-0 space-y-3 rounded-xl border border-[#BBF7D0] bg-[#F7FEF9] p-3">
        <h4 className="text-sm font-semibold text-[#166534]">连续型：产品重量 Y（克）</h4>
        <DensityChart
          model={model}
          range={[lo, hi]}
          shadeColor="#4ADE80"
          point={{ x, y: model.pdf(x) }}
          step={0.01}
          xLabel="重量 y（克）：数轴上任何位置都可能"
          yLabel="密度"
          minWidth={300}
          formatReadout={(hx) => `重量 ${fnum(hx, 3)} 克处的密度 = ${fnum(model.pdf(hx), 4)}`}
          ariaLabel="连续型随机变量：连续的数轴与密度曲线"
        />
        <SliderField label="选一个重量 y" value={x} min={498.5} max={501.5} step={0.01} format={(v) => `${v.toFixed(2)} 克`} onChange={setX} />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="选择区间宽度">
          {WIDTHS.map((width) => (
            <Chip key={width} active={w === width} onClick={() => setW(width)}>
              {width === 0 ? "单个点" : `宽 ${width} 克`}
            </Chip>
          ))}
        </div>
        <Notice tone="green">
          {w === 0
            ? `只取一个点 y=${fnum(x, 2)} 克：点没有宽度，也就没有面积，P(Y=${fnum(x, 2)}) = 0。`
            : `在 ${fnum(lo, 3)} ~ ${fnum(hi, 3)} 克之间：P = ${fnum(prob, 6)}（${fpct(prob, 3)}）。区间越窄，面积越小，趋向 0。`}
        </Notice>
      </section>
    </div>
  );
}
