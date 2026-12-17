"use client";

import { useId, useState } from "react";

interface NumberFieldProps {
  label: string;
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  max?: number;
  /** 下限/上限是否可以取到（默认可以取到） */
  minExclusive?: boolean;
  maxExclusive?: boolean;
  unit?: string;
  /** 输入框右侧显示的提示 */
  hint?: string;
  /** 例如“百分位必须大于 0 且小于 100” */
  rangeMessage?: string;
  inputMode?: "decimal" | "numeric";
}

function format(value: number): string {
  if (!Number.isFinite(value)) {
    return "";
  }
  return String(Math.round(value * 1e6) / 1e6);
}

/**
 * 带校验的数字输入框：输入合法才会提交；不合法时保留文字并给出红色提示，
 * 提交的数值永远是有限数，并且落在允许范围内。
 */
export function NumberField({
  label,
  value,
  onCommit,
  min = -Infinity,
  max = Infinity,
  minExclusive = false,
  maxExclusive = false,
  unit,
  hint,
  rangeMessage,
  inputMode = "decimal",
}: NumberFieldProps) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);

  const shown = text ?? format(value);
  let error: string | null = null;
  if (text !== null) {
    const trimmed = text.trim();
    const n = Number(trimmed);
    if (trimmed === "" || !Number.isFinite(n)) {
      error = "请输入一个有效的数字";
    } else if (n < min || (minExclusive && n === min) || n > max || (maxExclusive && n === max)) {
      error = rangeMessage ?? `数值必须在 ${minExclusive ? "(" : "["}${min}, ${max}${maxExclusive ? ")" : "]"} 范围内`;
    }
  }

  function handleChange(next: string) {
    setText(next);
    const trimmed = next.trim();
    const n = Number(trimmed);
    if (trimmed === "" || !Number.isFinite(n)) {
      return;
    }
    if (n < min || (minExclusive && n === min) || n > max || (maxExclusive && n === max)) {
      return;
    }
    onCommit(n);
  }

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm text-[#475569]">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          value={shown}
          aria-invalid={error !== null}
          onChange={(event) => handleChange(event.target.value)}
          onBlur={() => setText(null)}
          className={`w-full min-w-0 rounded-lg border bg-white px-3 py-2 text-sm tabular-nums text-[#0F172A] outline-none transition focus:ring-2 ${
            error ? "border-[#DC2626] focus:ring-[#FECACA]" : "border-[#CBD5E1] focus:border-[#2563EB] focus:ring-[#BFDBFE]"
          }`}
        />
        {unit ? <span className="shrink-0 text-sm text-[#64748B]">{unit}</span> : null}
      </div>
      {error ? (
        <p className="text-xs text-[#B91C1C]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-5 text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}
