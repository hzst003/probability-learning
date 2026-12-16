"use client";

import { useId } from "react";

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** 把内部数值转换成显示文字，例如 (v) => `${v}%` */
  format: (value: number) => string;
  onChange: (value: number) => void;
  disabled?: boolean;
  hint?: string;
}

/** 带数值显示的滑块，所有计算器共用 */
export function SliderField({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
  disabled = false,
  hint,
}: SliderFieldProps) {
  const id = useId();
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <label htmlFor={id} className="text-[#475569]">
          {label}
        </label>
        <span className="font-semibold tabular-nums text-[#1D4ED8]">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full cursor-pointer accent-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
      />
      {hint ? <p className="text-xs leading-5 text-[#64748B]">{hint}</p> : null}
    </div>
  );
}
