"use client";

import { useState } from "react";

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  /** 只接受整数 */
  integer?: boolean;
  /** 同时显示滑块 */
  slider?: boolean;
  disabled?: boolean;
}

/**
 * 带校验的数字输入：输入框保留用户原始文字，只有合法数字才会提交给父组件；
 * 非法或越界输入显示提示，不会把 NaN 传进计算。
 */
export function NumberField({ label, value, onChange, min, max, step = 1, unit, integer = false, slider = false, disabled = false }: NumberFieldProps) {
  const [text, setText] = useState(String(value));
  const [prevValue, setPrevValue] = useState(value);
  const [error, setError] = useState<string | null>(null);

  if (value !== prevValue) {
    setPrevValue(value);
    if (Number(text) !== value) {
      setText(String(value));
      setError(null);
    }
  }

  function commit(raw: string) {
    setText(raw);
    const trimmed = raw.trim();
    if (trimmed === "") {
      setError("请输入数字");
      return;
    }
    const v = Number(trimmed);
    if (!Number.isFinite(v)) {
      setError("不是有效数字");
      return;
    }
    if (integer && !Number.isInteger(v)) {
      setError("必须是整数");
      return;
    }
    if (v < min || v > max) {
      setError(`范围 ${min} ～ ${max}`);
      return;
    }
    setError(null);
    onChange(v);
  }

  return (
    <label className="block text-sm text-[#334155]">
      <span className="flex items-center justify-between gap-2">
        <span>{label}</span>
        {unit ? <span className="text-xs text-[#94A3B8]">{unit}</span> : null}
      </span>
      <input
        type="number"
        inputMode="decimal"
        value={text}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(e) => commit(e.target.value)}
        aria-invalid={error !== null}
        className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm tabular-nums text-[#0F172A] outline-none transition focus:border-[#2563EB] disabled:bg-[#F1F5F9] disabled:text-[#94A3B8] ${
          error ? "border-[#F87171]" : "border-[#CBD5E1]"
        }`}
      />
      {slider ? (
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={Math.min(max, Math.max(min, value))}
          disabled={disabled}
          onChange={(e) => commit(e.target.value)}
          className="mt-2 w-full accent-[#2563EB]"
          aria-label={`${label}滑块`}
        />
      ) : null}
      {error ? <span className="mt-1 block text-xs text-[#DC2626]">{error}（计算仍使用上一个有效值 {value}）</span> : null}
    </label>
  );
}
