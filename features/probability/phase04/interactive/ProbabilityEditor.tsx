"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, RotateCcw, Wand2 } from "lucide-react";
import { checkPmf, clamp, fmt, roundTo, type PmfCheck } from "../utils/random";

interface ProbabilityEditorProps {
  /** 取值 x_i */
  values: readonly number[];
  /** 当前概率 p_i */
  probs: number[];
  onChange: (next: number[]) => void;
  onReset: () => void;
  selectedIndex?: number | null;
  onSelect?: (index: number) => void;
}

/** 概率分布列编辑器：每个取值一个滑块 + 一个数字输入框，并有“恢复默认 / 自动归一化”按钮 */
export function ProbabilityEditor({
  values,
  probs,
  onChange,
  onReset,
  selectedIndex = null,
  onSelect,
}: ProbabilityEditorProps) {
  // 用户正在输入的原始文字（例如输入中的 "0." 或空字符串），避免输入过程中被改写
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const check = checkPmf(probs);

  function setProb(index: number, raw: string) {
    setDrafts((prev) => ({ ...prev, [index]: raw }));
    const parsed = raw.trim() === "" ? 0 : Number(raw);
    const next = probs.slice();
    next[index] = roundTo(clamp(Number.isFinite(parsed) ? parsed : 0, 0, 1), 4);
    onChange(next);
  }

  function displayValue(index: number): string {
    const draft = drafts[index];
    if (draft !== undefined) {
      const parsed = draft.trim() === "" ? 0 : Number(draft);
      if (parsed === probs[index]) {
        return draft;
      }
    }
    return String(roundTo(probs[index], 4));
  }

  function normalize() {
    const total = probs.reduce((a, b) => a + b, 0);
    if (total <= 0) {
      return;
    }
    setDrafts({});
    const scaled = probs.map((p) => roundTo(p / total, 4));
    // 4 位小数取整后总和可能差 0.0001，把差额补到最大的那一项上，保证总和恰好为 1
    const diff = roundTo(1 - scaled.reduce((a, b) => a + b, 0), 4);
    if (diff !== 0) {
      const largest = scaled.indexOf(Math.max(...scaled));
      scaled[largest] = roundTo(scaled[largest] + diff, 4);
    }
    onChange(scaled);
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {values.map((x, i) => {
          const active = selectedIndex === i;
          return (
            <li
              key={x}
              className={`grid grid-cols-[4.5rem_1fr_5.5rem] items-center gap-3 rounded-lg border px-3 py-2 ${
                active ? "border-[#2563EB] bg-[#EFF6FF]" : "border-[#E2E8F0] bg-white"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect?.(i)}
                className="text-left text-sm font-semibold text-[#0F172A] hover:text-[#2563EB]"
              >
                X = {x}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={probs[i]}
                onChange={(event) => {
                  setDrafts((prev) => {
                    const next = { ...prev };
                    delete next[i];
                    return next;
                  });
                  const next = probs.slice();
                  next[i] = roundTo(Number(event.target.value), 4);
                  onChange(next);
                  onSelect?.(i);
                }}
                aria-label={`X=${x} 的概率滑块`}
                className="h-2 w-full cursor-pointer accent-[#2563EB]"
              />
              <input
                type="number"
                min={0}
                max={1}
                step={0.01}
                inputMode="decimal"
                value={displayValue(i)}
                onChange={(event) => setProb(i, event.target.value)}
                onFocus={() => onSelect?.(i)}
                aria-label={`X=${x} 的概率`}
                className="w-full rounded-md border border-[#CBD5E1] px-2 py-1 text-right text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </li>
          );
        })}
      </ul>

      <PmfStatus check={check} />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setDrafts({});
            onReset();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#334155] transition hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          <RotateCcw className="h-4 w-4" />
          恢复默认数据
        </button>
        <button
          type="button"
          onClick={normalize}
          disabled={check.total <= 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#334155] transition hover:border-[#2563EB] hover:text-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Wand2 className="h-4 w-4" />
          自动归一化（让总和等于 1）
        </button>
      </div>
    </div>
  );
}

/** 概率总和提示：等于 1 显示绿色，否则显示红色错误 */
export function PmfStatus({ check }: { check: PmfCheck }) {
  if (check.valid) {
    return (
      <div
        role="status"
        className="flex items-start gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-sm leading-6 text-[#166534]"
      >
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        概率总和 = {fmt(check.total, 2)}，是合法的分布列。
      </div>
    );
  }
  const message = check.sumsToOne
    ? "有概率不在 0 到 1 之间。"
    : `概率总和 = ${fmt(check.total, 2)}，必须等于 1（${check.gap > 0 ? "多了" : "少了"} ${fmt(Math.abs(check.gap), 2)}）。请调整某些概率，或点击“自动归一化”。`;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm leading-6 text-[#991B1B]"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      错误：{message}
    </div>
  );
}
