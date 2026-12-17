"use client";

import { useState } from "react";

interface CellInputProps {
  value: number;
  onCommit: (value: number) => void;
  min: number;
  max: number;
  ariaLabel: string;
  /** 只接受整数 */
  integer?: boolean;
}

/** 表格里的紧凑数字输入框：输入合法才会提交；不合法时保留文字并显示红色边框，失去焦点后恢复为当前数据 */
export function CellInput({ value, onCommit, min, max, ariaLabel, integer = false }: CellInputProps) {
  const [text, setText] = useState<string | null>(null);

  function validate(raw: string): number | null {
    const trimmed = raw.trim();
    const n = Number(trimmed);
    if (trimmed === "" || !Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
      return null;
    }
    return n;
  }

  const shown = text ?? String(Math.round(value * 1e6) / 1e6);
  const invalid = text !== null && validate(text) === null;

  return (
    <input
      type="text"
      inputMode={integer ? "numeric" : "decimal"}
      aria-label={ariaLabel}
      aria-invalid={invalid}
      title={invalid ? `请输入 ${min}~${max} 的${integer ? "整数" : "数"}` : undefined}
      value={shown}
      onChange={(event) => {
        setText(event.target.value);
        const n = validate(event.target.value);
        if (n !== null) {
          onCommit(n);
        }
      }}
      onBlur={() => setText(null)}
      className={`w-20 rounded-md border bg-white px-2 py-1 text-right text-sm tabular-nums text-[#0F172A] outline-none transition focus:ring-2 ${
        invalid ? "border-[#DC2626] focus:ring-[#FECACA]" : "border-[#CBD5E1] focus:border-[#2563EB] focus:ring-[#BFDBFE]"
      }`}
    />
  );
}
