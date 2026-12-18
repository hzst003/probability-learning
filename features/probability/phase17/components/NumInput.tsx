"use client";

import { useState } from "react";

interface NumInputProps {
  value: number;
  onCommit: (value: number) => void;
  label: string;
  step?: number;
  min?: number;
  max?: number;
  className?: string;
}

/** 数字输入框：输入过程中允许暂时为空或非法，只有合法数字才提交 */
export function NumInput({ value, onCommit, label, step = 0.1, min, max, className = "" }: NumInputProps) {
  const [text, setText] = useState(String(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    if (Number(text) !== value) setText(String(value));
  }
  const num = Number(text);
  const bad = text.trim() === "" || !Number.isFinite(num) || (min !== undefined && num < min) || (max !== undefined && num > max);
  return (
    <input
      type="number"
      inputMode="decimal"
      step={step}
      min={min}
      max={max}
      value={text}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        const v = Number(t);
        if (t.trim() !== "" && Number.isFinite(v) && (min === undefined || v >= min) && (max === undefined || v <= max)) onCommit(v);
      }}
      aria-label={label}
      aria-invalid={bad}
      className={`w-full min-w-0 rounded-md border px-2 py-1 text-right text-sm tabular-nums outline-none focus:border-[#2563EB] ${
        bad ? "border-[#F87171] bg-[#FEF2F2]" : "border-[#CBD5E1] bg-white"
      } ${className}`}
    />
  );
}

/** 带标签的数字输入 */
export function LabeledNum({ label, unit, ...rest }: NumInputProps & { unit?: string }) {
  return (
    <label className="block text-sm text-[#334155]">
      <span className="text-xs text-[#64748B]">
        {label}
        {unit ? `（${unit}）` : ""}
      </span>
      <div className="mt-1">
        <NumInput label={label} {...rest} />
      </div>
    </label>
  );
}
