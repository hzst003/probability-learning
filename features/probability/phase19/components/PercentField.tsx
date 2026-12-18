"use client";

import { NumInput } from "../../phase17/components/NumInput";

interface PercentFieldProps {
  label: string;
  /** 概率值（0～1） */
  value: number;
  onChange: (value: number) => void;
  /** 滑块范围（概率值） */
  min?: number;
  max?: number;
  /** 滑块步长（概率值） */
  step?: number;
  hint?: string;
}

/** 概率参数：滑块快速调节 + 百分数输入框精确输入 */
export function PercentField({ label, value, onChange, min = 0, max = 1, step = 0.01, hint }: PercentFieldProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-[#475569]">{label}</span>
        <span className="flex w-28 items-center gap-1">
          <NumInput label={`${label}（%）`} value={Math.round(value * 1e6) / 1e4} onCommit={(v) => onChange(v / 100)} step={step * 100} min={0} max={100} />
          <span className="text-xs text-[#64748B]">%</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        className="h-2 w-full cursor-pointer accent-[#2563EB]"
      />
      {hint ? <p className="text-xs leading-5 text-[#64748B]">{hint}</p> : null}
    </div>
  );
}
