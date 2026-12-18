"use client";

import "katex/dist/katex.min.css";
import { useEffect, useState, type ReactNode } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { ActionButton, Chip } from "../../phase05/interactive/ui";

export const AXIS_TICK = { fontSize: 11, fill: "#64748B" };
export const DONE = Number.MAX_SAFE_INTEGER;

export const COLORS = {
  blue: "#2563EB",
  green: "#16A34A",
  orange: "#F59E0B",
  red: "#DC2626",
  slate: "#64748B",
  purple: "#7C3AED",
} as const;

export const SPEEDS = [
  { label: "慢", seconds: 20 },
  { label: "中", seconds: 8 },
  { label: "快", seconds: 3 },
] as const;

/**
 * 逐帧播放：progress 从 0 增加到 total。
 * progress = DONE 表示“完整显示”。只在定时器回调里更新状态。
 */
export function usePlayback(total: number, seconds: number, tickMs = 50) {
  const [progress, setProgress] = useState<number>(DONE);
  const [playing, setPlaying] = useState(false);
  const running = playing && progress < total;
  const inc = Math.max(total / ((seconds * 1000) / tickMs), 1e-9);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setProgress((p) => (p + inc >= total ? DONE : p + inc));
    }, tickMs);
    return () => window.clearInterval(id);
  }, [running, inc, total, tickMs]);

  return {
    /** 当前显示到的位置（已截断到 total） */
    position: Math.min(progress, total),
    running,
    finished: progress >= total,
    start: () => {
      if (progress >= total) setProgress(0);
      setPlaying(true);
    },
    restart: () => {
      setProgress(0);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    showAll: () => {
      setPlaying(false);
      setProgress(DONE);
    },
  };
}

export function PlaybackBar({
  running,
  finished,
  onStart,
  onPause,
  onRestart,
  speed,
  onSpeed,
  startLabel = "开始模拟",
  extra,
}: {
  running: boolean;
  finished: boolean;
  onStart: () => void;
  onPause: () => void;
  onRestart: () => void;
  speed: number;
  onSpeed: (i: number) => void;
  startLabel?: string;
  extra?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {running ? (
        <ActionButton variant="primary" onClick={onPause}>
          <Pause className="h-4 w-4" />
          暂停
        </ActionButton>
      ) : (
        <ActionButton variant="primary" onClick={onStart}>
          <Play className="h-4 w-4" />
          {finished ? startLabel : "继续"}
        </ActionButton>
      )}
      <ActionButton onClick={onRestart}>
        <RotateCcw className="h-4 w-4" />
        重新开始（新随机数）
      </ActionButton>
      {extra}
      <div className="flex items-center gap-1.5 sm:ml-auto">
        <span className="text-xs text-[#64748B]">动画速度</span>
        {SPEEDS.map((s, i) => (
          <Chip key={s.label} active={speed === i} onClick={() => onSpeed(i)}>
            {s.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

export function ErrorList({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm leading-7 text-[#991B1B]" role="alert">
      <p className="font-semibold">参数有误，已暂停计算：</p>
      <ul className="list-disc pl-5">
        {errors.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </div>
  );
}

export function ChartBox({ title, children, note, height = 260 }: { title: ReactNode; children: ReactNode; note?: ReactNode; height?: number }) {
  return (
    <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-3">
      <p className="mb-1 text-sm font-semibold text-[#0F172A]">{title}</p>
      <div style={{ height }} className="w-full">
        {children}
      </div>
      {note ? <p className="mt-1 text-xs leading-6 text-[#64748B]">{note}</p> : null}
    </div>
  );
}

/** 安全格式化：非有限值显示 “—” */
export function fmtNum(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return "—";
  const f = 10 ** digits;
  const r = Math.round(v * f) / f;
  return (r === 0 ? 0 : r).toFixed(digits);
}

export function fmtPercent(v: number, digits = 1): string {
  return Number.isFinite(v) ? `${fmtNum(v * 100, digits)}%` : "—";
}
