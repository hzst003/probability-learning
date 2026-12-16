"use client";

import { useState } from "react";
import { SliderField } from "../components/SliderField";
import {
  allDefectiveDraws,
  allGoodDraws,
  formatPercent,
  formatProb,
  twoDrawTree,
} from "../utils/probability";
import { DrawTree } from "../visuals/DrawTree";

export function DrawTreeDemo() {
  const [total, setTotal] = useState(100);
  const [defective, setDefective] = useState(10);
  const [replace, setReplace] = useState(false);

  // 不合格数必须在 1 到 total−1 之间（两类产品都至少有 1 件）
  const safeDefective = Math.min(Math.max(defective, 1), total - 1);
  const tree = twoDrawTree(total, safeDefective, replace);
  const two = allDefectiveDraws(total, safeDefective, 2, replace);
  const three = allDefectiveDraws(total, safeDefective, 3, replace);
  const goodTwo = allGoodDraws(total, safeDefective, 2, replace);
  const independentProduct = (safeDefective / total) ** 2;

  const secondGivenBad = tree.secondBadAfterBad;
  const secondPlain = safeDefective / total;
  const changed = Math.abs(secondGivenBad - secondPlain) > 1e-12;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <SliderField
          label="一批产品的总数"
          value={total}
          min={10}
          max={200}
          step={1}
          format={(v) => `${v} 件`}
          onChange={(v) => {
            setTotal(v);
            setDefective((d) => Math.min(Math.max(d, 1), v - 1));
          }}
        />
        <SliderField
          label="其中不合格品的数量"
          value={safeDefective}
          min={1}
          max={total - 1}
          step={1}
          format={(v) => `${v} 件（${formatPercent(v / total, 1)}）`}
          onChange={setDefective}
        />
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="抽取方式">
        {[
          { value: false, label: "不放回抽取" },
          { value: true, label: "有放回抽取" },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={replace === option.value}
            onClick={() => setReplace(option.value)}
            className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
              replace === option.value
                ? "border-[#2563EB] bg-[#2563EB] text-white"
                : "border-[#CBD5E1] bg-white text-[#475569] hover:border-[#2563EB]"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-2">
        <DrawTree total={total} defective={safeDefective} replace={replace} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2" role="status">
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-sm leading-7 text-[#14532D]">
          <p className="font-semibold">两件都不合格</p>
          <p>
            P = {safeDefective}/{total} × {replace ? safeDefective : safeDefective - 1}/{replace ? total : total - 1} ={" "}
            <span className="font-semibold">{formatProb(two.joint, 6)}</span>（{formatPercent(two.joint, 3)}）
          </p>
        </div>
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-sm leading-7 text-[#1E3A8A]">
          <p className="font-semibold">三件都不合格</p>
          <p>
            P = {three.steps.map((s) => `${s.remainingDefective}/${s.remainingTotal}`).join(" × ")} ={" "}
            <span className="font-semibold">{formatProb(three.joint, 7)}</span>
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm leading-7 text-[#334155]">
          <p className="font-semibold">两件都合格</p>
          <p>
            P = <span className="font-semibold">{formatProb(goodTwo, 6)}</span>；至少一件不合格 ={" "}
            <span className="font-semibold">{formatProb(1 - goodTwo, 6)}</span>
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm leading-7 text-[#334155]">
          <p className="font-semibold">第 2 次的概率有没有被第 1 次影响？</p>
          <p>
            第 1 次抽到不合格后，第 2 次不合格的概率是 {formatProb(secondGivenBad, 5)}；
            不知道第 1 次结果时是 {formatProb(secondPlain, 5)}。
            {changed ? "两者不同：不放回，两次抽取不独立。" : "两者相同：有放回，两次抽取独立。"}
          </p>
        </div>
      </div>

      <p className="rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 text-sm leading-7 text-[#9A3412]">
        对比：如果直接用“独立”的公式 P(A)×P(B) = {formatProb(independentProduct, 6)}。
        {changed
          ? `不放回时，它与正确结果 ${formatProb(two.joint, 6)} 不同，说明不放回时不能直接相乘。`
          : "有放回时两者完全相同，可以直接相乘。"}
      </p>
    </div>
  );
}
