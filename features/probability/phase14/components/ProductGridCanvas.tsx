"use client";

import { useEffect, useRef } from "react";

interface ProductGridCanvasProps {
  /** 每件产品的颜色，长度即产品数量 */
  colors: readonly string[];
  ariaLabel: string;
  /** 逻辑宽度（像素），CSS 上按 100% 自适应 */
  width?: number;
}

export function gridColumns(count: number): number {
  return Math.max(10, Math.ceil(Math.sqrt(count * 2)));
}

/** 用 Canvas 绘制大量产品方格，避免上万个 DOM 节点 */
export function ProductGridCanvas({ colors, ariaLabel, width = 800 }: ProductGridCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const count = colors.length;
  const cols = gridColumns(count);
  const rows = Math.max(1, Math.ceil(count / cols));
  const cell = width / cols;
  const height = Math.ceil(rows * cell);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = typeof window !== "undefined" ? Math.min(2, window.devicePixelRatio || 1) : 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const gap = cell >= 6 ? Math.min(2, cell * 0.12) : 0.4;
    for (let i = 0; i < count; i += 1) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      ctx.fillStyle = colors[i];
      ctx.fillRect(c * cell + gap / 2, r * cell + gap / 2, cell - gap, cell - gap);
    }
  }, [colors, count, cols, cell, width, height]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={ariaLabel}
      width={width}
      height={height}
      className="block h-auto w-full rounded-lg bg-white"
      style={{ aspectRatio: `${width} / ${height}` }}
    />
  );
}
