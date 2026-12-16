"use client";

import { useState } from "react";
import "katex/dist/katex.min.css";
import { BlockMath } from "react-katex";
import { SliderField } from "../../phase03/components/SliderField";
import { StepCdfChart } from "../charts/StepCdfChart";
import {
  DEFAULT_SALES_PROBS,
  SALES_COUNT_VALUES,
  cdfAt,
  checkPmf,
  fmtAuto,
  roundTo,
} from "../utils/random";
import { ProbabilityEditor } from "./ProbabilityEditor";

const LO = SALES_COUNT_VALUES[0] - 1;
const HI = SALES_COUNT_VALUES[SALES_COUNT_VALUES.length - 1] + 1;

/** 第 24 课：累计概率交互图（阶梯函数 + 逐项累加过程 + 可编辑数据） */
export function CdfExplorer() {
  const [probs, setProbs] = useState<number[]>([...DEFAULT_SALES_PROBS]);
  const [pinned, setPinned] = useState(2);
  const [hover, setHover] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(2);

  const x = hover ?? pinned;
  const check = checkPmf(probs);
  const included = SALES_COUNT_VALUES.map((v, i) => ({ v, i })).filter((item) => item.v <= x);
  const F = cdfAt(SALES_COUNT_VALUES, probs, x);

  const xText = String(roundTo(x, 2));
  const lines: string[] = [`F(${xText})=P(X\\leq ${xText})`];
  if (included.length === 0) {
    lines.push(`\\text{没有任何取值 } x_i\\leq ${xText}\\text{，所以 }F(${xText})=0`);
  } else {
    lines.push(`=${included.map((item) => `P(X=${item.v})`).join("+")}`);
    lines.push(`=${included.map((item) => fmtAuto(probs[item.i])).join("+")}`);
    lines.push(`=${fmtAuto(F)}`);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">
              分布函数 F(x) 的阶梯图（移动鼠标读取 x，点击固定 x）
            </p>
            <StepCdfChart
              values={SALES_COUNT_VALUES}
              probs={probs}
              x={x}
              onHover={setHover}
              onPick={(value) => setPinned(value)}
              ariaLabel="可交互的分布函数阶梯图"
            />
          </div>
          <SliderField
            label="用滑块选择 x"
            value={pinned}
            min={LO}
            max={HI}
            step={0.1}
            format={(v) => `x = ${roundTo(v, 1)}`}
            onChange={(value) => {
              setPinned(roundTo(value, 1));
            }}
            hint="x 可以不是整数，例如 x = 2.5：销量不超过 2.5 件，等价于不超过 2 件。"
          />
          <div className="flex flex-wrap gap-2">
            {SALES_COUNT_VALUES.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setPinned(v)}
                aria-pressed={pinned === v}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  pinned === v
                    ? "border-[#2563EB] bg-[#2563EB] text-white"
                    : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB]"
                }`}
              >
                x = {v}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">修改概率分布列（图表随数据自动更新）</p>
          <ProbabilityEditor
            values={SALES_COUNT_VALUES}
            probs={probs}
            onChange={setProbs}
            onReset={() => {
              setProbs([...DEFAULT_SALES_PROBS]);
              setSelected(2);
            }}
            selectedIndex={selected}
            onSelect={setSelected}
          />
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4" role="status">
        <p className="text-sm font-semibold text-[#166534]">
          当前 x = {xText}
          {hover !== null ? "（鼠标位置）" : "（已固定）"}，实时累计概率 F({xText}) = {fmtAuto(F)}
        </p>
        <div className="lesson-formula-scroll text-center">
          {lines.map((line, index) => (
            <BlockMath key={index} math={line} />
          ))}
        </div>
        {!check.valid ? (
          <p className="text-sm leading-6 text-[#991B1B]">
            注意：概率总和是 {fmtAuto(check.total)}，不等于 1。分布函数最终不会停在 1，这说明数据不是合法的分布列。
          </p>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[420px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#EFF6FF] text-[#1D4ED8]">
              <th className="px-3 py-2 font-semibold">销售数量 x</th>
              {SALES_COUNT_VALUES.map((v) => (
                <th key={v} className="px-3 py-2 font-semibold tabular-nums">{v}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="bg-white">
              <th scope="row" className="border-t border-[#E2E8F0] px-3 py-2 font-medium">P(X=x)</th>
              {probs.map((p, i) => (
                <td key={i} className="border-t border-[#E2E8F0] px-3 py-2 tabular-nums">{fmtAuto(p)}</td>
              ))}
            </tr>
            <tr className="bg-[#F8FAFC]">
              <th scope="row" className="border-t border-[#E2E8F0] px-3 py-2 font-medium">F(x)=P(X≤x)</th>
              {SALES_COUNT_VALUES.map((v) => (
                <td key={v} className="border-t border-[#E2E8F0] px-3 py-2 font-semibold tabular-nums text-[#1D4ED8]">
                  {fmtAuto(cdfAt(SALES_COUNT_VALUES, probs, v))}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
