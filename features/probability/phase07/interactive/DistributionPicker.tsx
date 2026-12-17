"use client";

import "katex/dist/katex.min.css";
import { useMemo, useState } from "react";
import { BlockMath, InlineMath } from "react-katex";
import { ArrowRight, CheckCircle2, RotateCcw, Shuffle, XCircle } from "lucide-react";
import { ActionButton, StatCard } from "../../phase05/interactive/ui";
import { DensityChart } from "../../phase06/charts/DensityChart";
import { makeDensity, type DensityModel } from "../../phase06/utils/continuous";
import {
  CONTINUOUS_MODELS,
  CONTINUOUS_MODEL_IDS,
  PICKER_SCENARIOS,
  type ContinuousModelId,
  type PickerScenario,
} from "../data/pickerScenarios";
import { makeNormalModel } from "../utils/normal";

function shuffledOrder(length: number): number[] {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function modelOf(curve: PickerScenario["curve"]): DensityModel {
  if (curve.kind === "normal") {
    return makeNormalModel(curve.mu, curve.sigma);
  }
  if (curve.kind === "uniform") {
    return makeDensity({ kind: "uniform", a: curve.a, b: curve.b });
  }
  return makeDensity({ kind: "exponential", lambda: curve.lambda });
}

function ScenarioCurve({ scenario }: { scenario: PickerScenario }) {
  const model = useMemo(() => modelOf(scenario.curve), [scenario]);
  return (
    <div className="space-y-1">
      <DensityChart
        model={model}
        xLabel={scenario.curve.xLabel}
        yLabel="密度 f(x)"
        minWidth={300}
        markers={[{ x: model.mean, label: `E(X)=${Number(model.mean.toPrecision(3))}`, color: "#16A34A" }]}
        ariaLabel={`${CONTINUOUS_MODELS[scenario.answer].name}的密度曲线`}
      />
      <p className="text-xs text-[#64748B]">{scenario.example}</p>
    </div>
  );
}

/** 第 40 课：连续概率分布选择器——真实场景判断游戏 */
export function DistributionPicker() {
  const [order, setOrder] = useState<number[] | null>(null);
  const [position, setPosition] = useState(0);
  const [choice, setChoice] = useState<ContinuousModelId | null>(null);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState(0);

  const total = PICKER_SCENARIOS.length;

  function begin() {
    setOrder(shuffledOrder(total));
    setPosition(0);
    setChoice(null);
    setCorrect(0);
    setAnswered(0);
  }

  if (order === null) {
    return (
      <div className="space-y-4 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-5 text-center">
        <p className="text-base font-semibold text-[#1D4ED8]">连续概率分布选择器</p>
        <p className="mx-auto max-w-xl text-sm leading-7 text-[#1E3A8A]">
          共 {total} 个真实场景，随机出题。读完场景后选择最合适的概率模型：正态分布、均匀分布或指数分布。
          提交后会展示正确答案、判断理由、关键模型假设、对应的密度曲线与公式，以及其他模型为什么不合适。
        </p>
        <ActionButton variant="primary" onClick={begin}>
          <Shuffle className="h-4 w-4" />
          开始挑战（随机出题）
        </ActionButton>
      </div>
    );
  }

  const finished = position >= order.length;
  const scenario = finished ? null : PICKER_SCENARIOS[order[position]];
  const isCorrect = scenario !== null && choice === scenario.answer;
  const percent = answered > 0 ? Math.round((correct / answered) * 100) : 0;

  function choose(model: ContinuousModelId) {
    if (choice !== null || scenario === null) {
      return;
    }
    setChoice(model);
    setAnswered((value) => value + 1);
    if (model === scenario.answer) {
      setCorrect((value) => value + 1);
    }
  }

  function next() {
    setChoice(null);
    setPosition((value) => value + 1);
  }

  return (
    <div className="space-y-4" aria-live="polite">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="当前进度" value={`${Math.min(position + 1, total)} / ${total}`} tone="slate" />
        <StatCard label="答对题数" value={`${correct} / ${answered}`} tone="green" />
        <StatCard label="正确率" value={answered > 0 ? `${percent}%` : "—"} tone="blue" />
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={position}>
        <div className="h-full rounded-full bg-[#2563EB] transition-all" style={{ width: `${(Math.min(position, total) / total) * 100}%` }} />
      </div>

      {scenario ? (
        <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
          <div>
            <p className="text-xs font-semibold text-[#2563EB]">场景 {position + 1}</p>
            <p className="mt-1 text-[15px] leading-7 text-[#0F172A]">{scenario.text}</p>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            {CONTINUOUS_MODEL_IDS.map((id) => {
              const info = CONTINUOUS_MODELS[id];
              const picked = choice === id;
              const right = choice !== null && id === scenario.answer;
              let style = "border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#2563EB]";
              if (choice !== null) {
                if (right) {
                  style = "border-[#16A34A] bg-[#F0FDF4] text-[#166534]";
                } else if (picked) {
                  style = "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]";
                } else {
                  style = "border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]";
                }
              }
              return (
                <button
                  key={id}
                  type="button"
                  disabled={choice !== null}
                  onClick={() => choose(id)}
                  className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${style}`}
                >
                  {choice !== null && right ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
                  {choice !== null && picked && !right ? <XCircle className="h-4 w-4 shrink-0" /> : null}
                  <span>
                    {info.name}
                    <span className="ml-2 block text-xs font-normal opacity-80 sm:inline">
                      <InlineMath math={info.notation} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {choice !== null ? (
            <div className="space-y-3">
              <div
                className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                  isCorrect ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]" : "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                }`}
              >
                {isCorrect ? "回答正确！" : `回答错误。正确答案是：${CONTINUOUS_MODELS[scenario.answer].name}。`}
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm leading-7 text-[#334155]">
                  <p>
                    <span className="font-semibold text-[#0F172A]">判断理由：</span>
                    {scenario.reason}
                  </p>
                  <div>
                    <p className="font-semibold text-[#0F172A]">关键模型假设：</p>
                    <ul className="mt-1 flex flex-wrap gap-1.5">
                      {scenario.assumptions.map((item) => (
                        <li key={item} className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-xs text-[#1D4ED8]">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-[#0F172A]">
                      典型数学公式：{CONTINUOUS_MODELS[scenario.answer].name} <InlineMath math={CONTINUOUS_MODELS[scenario.answer].notation} />
                    </p>
                    <div className="overflow-x-auto">
                      <BlockMath math={CONTINUOUS_MODELS[scenario.answer].formula} />
                      <BlockMath math={CONTINUOUS_MODELS[scenario.answer].moments} />
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold text-[#0F172A]">为什么其他模型不合适：</p>
                    <ul className="mt-1 space-y-1">
                      {CONTINUOUS_MODEL_IDS.filter((id) => id !== scenario.answer).map((id) => (
                        <li key={id}>
                          <span className="font-medium text-[#B91C1C]">{CONTINUOUS_MODELS[id].name}：</span>
                          {scenario.whyNot[id]}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[#0F172A]">对应的密度曲线（绿色虚线是平均值）</p>
                  <ScenarioCurve scenario={scenario} />
                </div>
              </div>

              <ActionButton variant="primary" onClick={next}>
                {position + 1 < total ? "下一题" : "查看成绩"}
                <ArrowRight className="h-4 w-4" />
              </ActionButton>
            </div>
          ) : (
            <p className="text-xs leading-6 text-[#64748B]">
              提示：先问三个问题——取值范围是全体实数、一个有限区间，还是非负数？曲线是钟形、矩形，还是递减的？现实条件是“围绕中心波动”、“固定区间内等可能”，还是“恒定速率下的等待”？
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-center">
          <p className="text-lg font-semibold text-[#166534]">
            挑战完成：答对 {correct} / {total} 题（{percent}%）
          </p>
          <p className="text-sm leading-7 text-[#166534]">
            {percent === 100
              ? "全部答对！你已经能根据取值范围、曲线形状和现实条件选择连续分布。"
              : "回顾判断依据：围绕中心对称波动 → 正态；固定区间内等可能 → 均匀；恒定速率下的等待时间 → 指数。再来一次，题目顺序会重新随机排列。"}
          </p>
          <ActionButton variant="primary" onClick={begin}>
            <RotateCcw className="h-4 w-4" />
            再来一轮
          </ActionButton>
        </div>
      )}
    </div>
  );
}
