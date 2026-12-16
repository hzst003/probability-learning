"use client";

import type { ReactNode } from "react";

type Tone = "blue" | "green" | "red" | "orange" | "slate";

const TONES: Record<Tone, { box: string; label: string; value: string }> = {
  blue: { box: "border-[#BFDBFE] bg-[#EFF6FF]", label: "text-[#1D4ED8]", value: "text-[#1E3A8A]" },
  green: { box: "border-[#BBF7D0] bg-[#F0FDF4]", label: "text-[#166534]", value: "text-[#166534]" },
  red: { box: "border-[#FECACA] bg-[#FEF2F2]", label: "text-[#991B1B]", value: "text-[#991B1B]" },
  orange: { box: "border-[#FED7AA] bg-[#FFF7ED]", label: "text-[#9A3412]", value: "text-[#9A3412]" },
  slate: { box: "border-[#E2E8F0] bg-white", label: "text-[#64748B]", value: "text-[#0F172A]" },
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  tone?: Tone;
  hint?: ReactNode;
}

export function StatCard({ label, value, tone = "slate", hint }: StatCardProps) {
  const style = TONES[tone];
  return (
    <div className={`min-w-0 rounded-xl border p-3 ${style.box}`}>
      <p className={`text-xs ${style.label}`}>{label}</p>
      <p className={`mt-1 break-words text-lg font-bold tabular-nums ${style.value}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-xs leading-5 text-[#64748B]">{hint}</p> : null}
    </div>
  );
}

interface ChipProps {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** 可切换的小按钮（预设值、选项） */
export function Chip({ active, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
        active
          ? "border-[#2563EB] bg-[#2563EB] text-white"
          : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB]"
      }`}
    >
      {children}
    </button>
  );
}

interface ActionButtonProps {
  onClick: () => void;
  children: ReactNode;
  variant?: "primary" | "ghost";
  disabled?: boolean;
}

export function ActionButton({ onClick, children, variant = "ghost", disabled = false }: ActionButtonProps) {
  const style =
    variant === "primary"
      ? "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
      : "border border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB]";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${style}`}
    >
      {children}
    </button>
  );
}

export function Notice({ children, tone = "blue" }: { children: ReactNode; tone?: "blue" | "green" | "red" | "orange" }) {
  const styles = {
    blue: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E3A8A]",
    green: "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]",
    red: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
    orange: "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]",
  } as const;
  return (
    <div className={`rounded-lg border px-3 py-2 text-sm leading-7 ${styles[tone]}`} role="status">
      {children}
    </div>
  );
}

export function PlaceholderBox({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-4 py-8 text-center text-sm text-[#64748B]">
      {children}
    </p>
  );
}

/** 校验行：显示分布列总和是否等于 1 */
export function SumCheck({ total, ok, label = "理论概率总和" }: { total: number; ok: boolean; label?: string }) {
  return (
    <p className={`text-xs ${ok ? "text-[#166534]" : "text-[#B91C1C]"}`}>
      {label}：{Number.isFinite(total) ? total.toFixed(10) : "—"} {ok ? "（= 1，校验通过）" : "（≠ 1，请检查参数）"}
    </p>
  );
}
