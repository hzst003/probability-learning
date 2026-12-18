"use client";

import "katex/dist/katex.min.css";
import type { ReactNode } from "react";
import { BlockMath } from "react-katex";
import { Chip } from "../../phase05/interactive/ui";

export const ALPHAS = [0.1, 0.05, 0.01] as const;

/** 显著性水平选择 */
export function AlphaPicker({ alpha, onChange }: { alpha: number; onChange: (a: number) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-20 text-xs font-medium text-[#64748B]">显著性水平</span>
      {ALPHAS.map((a) => (
        <Chip key={a} active={alpha === a} onClick={() => onChange(a)}>
          α = {a.toFixed(2)}
        </Chip>
      ))}
    </div>
  );
}

/** 白色面板 */
export function Panel({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-[#E2E8F0] bg-white p-4 ${className}`}>
      {title ? <p className="mb-2 text-sm font-semibold text-[#0F172A]">{title}</p> : null}
      {children}
    </div>
  );
}

/** 逐步计算列表（KaTeX） */
export function StepList({ steps }: { steps: { title: string; tex: string }[] }) {
  return (
    <ol className="space-y-1">
      {steps.map((st, i) => (
        <li key={`${st.title}-${i}`} className="flex flex-wrap items-center gap-2 rounded-lg bg-[#F8FAFC] px-3 py-1">
          <span className="w-28 shrink-0 text-xs font-semibold text-[#2563EB]">
            {i + 1}. {st.title}
          </span>
          <div className="min-w-0 flex-1 overflow-x-auto text-sm">
            <BlockMath math={st.tex} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** 统计决策结论框 */
export function Verdict({ reject, children }: { reject: boolean; children: ReactNode }) {
  return (
    <div
      className={`rounded-xl border p-4 text-sm leading-7 ${reject ? "border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]" : "border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]"}`}
      role="status"
    >
      {children}
    </div>
  );
}

/** “理论”与“模拟”标签，保证两类结果在界面上明确区分 */
export function KindBadge({ kind }: { kind: "theory" | "simulation" | "exact" }) {
  const style =
    kind === "theory"
      ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]"
      : kind === "exact"
        ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]"
        : "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]";
  const label = kind === "theory" ? "理论计算" : kind === "exact" ? "精确计算" : "随机模拟";
  return <span className={`inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${style}`}>{label}</span>;
}

/** 文本区数据输入 */
export function DataTextArea({
  label,
  value,
  onChange,
  invalid,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid: string[];
  rows?: number;
}) {
  return (
    <label className="block text-sm text-[#334155]">
      <span>{label}</span>
      <textarea
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        className={`mt-1 w-full resize-y rounded-lg border bg-white px-3 py-2 font-mono text-xs leading-5 text-[#0F172A] outline-none focus:border-[#2563EB] ${
          invalid.length > 0 ? "border-[#F87171]" : "border-[#CBD5E1]"
        }`}
      />
      {invalid.length > 0 ? (
        <span className="mt-1 block text-xs text-[#DC2626]">
          已忽略无法识别的内容：{invalid.slice(0, 5).join("、")}
          {invalid.length > 5 ? " 等" : ""}
        </span>
      ) : (
        <span className="mt-1 block text-xs text-[#94A3B8]">用逗号、空格或换行分隔数字</span>
      )}
    </label>
  );
}

/** 点击开始前的占位 */
export function StartHint({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-4 py-8 text-center text-sm text-[#64748B]">{children}</p>
  );
}
