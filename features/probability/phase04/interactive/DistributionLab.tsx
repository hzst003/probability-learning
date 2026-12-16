"use client";

import { useState } from "react";
import "katex/dist/katex.min.css";
import { BlockMath } from "react-katex";
import { ProbBarChart } from "../charts/ProbBarChart";
import {
  DEFAULT_SALES_PROBS,
  SALES_COUNT_VALUES,
  checkPmf,
  expectation,
  fmtAuto,
  roundTo,
} from "../utils/random";
import { ProbabilityEditor } from "./ProbabilityEditor";

const LABELS = SALES_COUNT_VALUES.map((v) => `${v} 件`);

/** 第 23 课：概率分布列实验室（含数学期望的逐步计算） */
export function DistributionLab() {
  const [probs, setProbs] = useState<number[]>([...DEFAULT_SALES_PROBS]);
  const [selected, setSelected] = useState<number | null>(3);

  const check = checkPmf(probs);
  const mean = expectation(SALES_COUNT_VALUES, probs);

  const terms = SALES_COUNT_VALUES.map((x, i) => `${x}(${fmtAuto(probs[i])})`);
  const products = SALES_COUNT_VALUES.map((x, i) => {
    const product = roundTo(x * probs[i], 6);
    return product === 0 ? "0" : fmtAuto(product);
  });

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="mb-1 text-sm font-semibold text-[#0F172A]">销售数量的概率分布（点击柱子查看概率）</p>
            <ProbBarChart
              labels={LABELS}
              probs={probs}
              selectedIndex={selected}
              onSelect={setSelected}
              xTitle="销售数量 X"
              ariaLabel="可编辑的销售数量概率分布列柱状图"
            />
          </div>
          <p
            className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-sm leading-7 text-[#1E3A8A]"
            role="status"
          >
            {selected === null
              ? "点击任意一根柱子，查看这个销售数量对应的概率。"
              : `你点击了 X = ${SALES_COUNT_VALUES[selected]}：P(X=${SALES_COUNT_VALUES[selected]}) = ${fmtAuto(probs[selected])}，` +
                `意思是“一天恰好卖出 ${SALES_COUNT_VALUES[selected]} 件”的可能性是 ${roundTo(probs[selected] * 100, 2)}%。`}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">修改每个销售数量的概率</p>
          <ProbabilityEditor
            values={SALES_COUNT_VALUES}
            probs={probs}
            onChange={setProbs}
            onReset={() => {
              setProbs([...DEFAULT_SALES_PROBS]);
              setSelected(3);
            }}
            selectedIndex={selected}
            onSelect={setSelected}
          />
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
        <p className="text-sm font-semibold text-[#166534]">实时计算数学期望 E(X)</p>
        {!check.valid ? (
          <p className="text-sm leading-6 text-[#991B1B]" role="alert">
            注意：目前概率总和是 {fmtAuto(check.total)}（不等于 1），这不是合法的分布列，下面的期望仅供参考。
          </p>
        ) : null}
        <div className="lesson-formula-scroll text-center">
          <BlockMath math={`E(X)=\\sum_i x_i p_i=${terms.join("+")}`} />
          <BlockMath math={`=${products.join("+")}`} />
          <BlockMath math={`=${fmtAuto(mean)}\\text{（件）}`} />
        </div>
      </div>
    </div>
  );
}
