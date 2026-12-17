"use client";

import { useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { clamp, fmt, mean, niceAxis } from "../../phase08/utils/stats";
import { leastSquaresLine } from "../utils/moments";

type Domain = [number, number];

interface PairScatterProps {
  xs: readonly number[];
  ys: readonly number[];
  xLabel: string;
  yLabel: string;
  /** 刻度与提示里的小数位 */
  digits?: number;
  /** 画出 x̄、ȳ 参考线 */
  showMeans?: boolean;
  /** 以 (x̄, ȳ) 为中心把图分成四个象限并着色：右上、左下为绿（乘积为正），左上、右下为红（乘积为负） */
  showQuadrants?: boolean;
  /** 点的颜色按偏差乘积的正负着色（绿正、红负） */
  colorByProduct?: boolean;
  /** 画最小二乘回归直线 */
  showRegression?: boolean;
  /** 在点旁边显示编号（例如第几天） */
  showIndex?: boolean;
  /** 编号前缀，例如“第”→“第 3”；默认直接显示数字 */
  selected?: number | null;
  onSelect?: (index: number | null) => void;
  /** 传入后允许拖动（或用方向键移动）点：返回新的 (x, y) */
  onMove?: (index: number, x: number, y: number) => void;
  /** 拖动时的取整步长，例如 1 表示取整数 */
  step?: { x: number; y: number };
  /** 左上角显示的文字，例如 ρ = 0.95 */
  badge?: string;
  height?: number;
  pointRadius?: number;
  /** 固定坐标范围（不传则按数据自动取“整齐”的范围） */
  xDomain?: Domain;
  yDomain?: Domain;
  ariaLabel: string;
}

const W = 640;
const MARGIN = { left: 64, right: 20, top: 18, bottom: 52 };
const GREEN = "#16A34A";
const RED = "#DC2626";
const BLUE = "#2563EB";
const ORANGE = "#F97316";

function autoDomain(values: readonly number[]): { domain: Domain; ticks: number[]; step: number } {
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) {
    const axis = niceAxis(0, 10, 6);
    return { domain: axis.domain, ticks: axis.ticks, step: axis.step };
  }
  const lo = Math.min(...finite);
  const hi = Math.max(...finite);
  const span = hi - lo;
  const pad = span > 0 ? span * 0.12 : Math.max(1, Math.abs(lo) * 0.1);
  const axis = niceAxis(lo - pad, hi + pad, 6);
  return { domain: axis.domain, ticks: axis.ticks, step: axis.step };
}

/**
 * 通用散点图（原生 SVG）：支持均值参考线、四象限着色、回归直线、点击选中，
 * 以及用鼠标/触摸拖动、方向键微调数据点。所有图形元素都由传入的真实数据计算得到。
 */
export function PairScatter({
  xs,
  ys,
  xLabel,
  yLabel,
  digits = 0,
  showMeans = false,
  showQuadrants = false,
  colorByProduct = false,
  showRegression = false,
  showIndex = false,
  selected = null,
  onSelect,
  onMove,
  step,
  badge,
  height = 380,
  pointRadius = 6,
  xDomain,
  yDomain,
  ariaLabel,
}: PairScatterProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const clipId = useId().replace(/:/g, "");
  const [frozen, setFrozen] = useState<{ x: Domain; y: Domain } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  const n = Math.min(xs.length, ys.length);
  const px: number[] = [];
  const py: number[] = [];
  for (let i = 0; i < n; i += 1) {
    px.push(Number.isFinite(xs[i]) ? xs[i] : 0);
    py.push(Number.isFinite(ys[i]) ? ys[i] : 0);
  }

  const ax = autoDomain(px);
  const ay = autoDomain(py);
  const dx: Domain = frozen?.x ?? xDomain ?? ax.domain;
  const dy: Domain = frozen?.y ?? yDomain ?? ay.domain;
  const xTicksAxis = niceAxis(dx[0], dx[1], 6);
  const yTicksAxis = niceAxis(dy[0], dy[1], 6);

  const plotW = W - MARGIN.left - MARGIN.right;
  const plotH = height - MARGIN.top - MARGIN.bottom;
  // 坐标取到 0.01 像素：服务端与浏览器的三角/对数函数最后一位可能不同，避免水合（hydration）属性不一致
  const round2 = (v: number) => Math.round(v * 100) / 100;
  const sx = (v: number) => round2(MARGIN.left + ((v - dx[0]) / (dx[1] - dx[0] || 1)) * plotW);
  const sy = (v: number) => round2(MARGIN.top + (1 - (v - dy[0]) / (dy[1] - dy[0] || 1)) * plotH);

  const mx = mean(px);
  const my = mean(py);
  const line = showRegression ? leastSquaresLine(px, py) : null;
  const tickDigitsX = xTicksAxis.step < 1 ? 1 : 0;
  const tickDigitsY = yTicksAxis.step < 1 ? 1 : 0;

  function toData(event: ReactPointerEvent<SVGElement>): { x: number; y: number } | null {
    const svg = svgRef.current;
    if (!svg) {
      return null;
    }
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return null;
    }
    const vx = ((event.clientX - rect.left) / rect.width) * W;
    const vy = ((event.clientY - rect.top) / rect.height) * height;
    const x = dx[0] + ((vx - MARGIN.left) / plotW) * (dx[1] - dx[0]);
    const y = dy[0] + (1 - (vy - MARGIN.top) / plotH) * (dy[1] - dy[0]);
    return { x, y };
  }

  function snap(value: number, unit: number | undefined, domain: Domain): number {
    const snapped = unit && unit > 0 ? Math.round(value / unit) * unit : value;
    return clamp(snapped, domain[0], domain[1]);
  }

  function handleDown(event: ReactPointerEvent<SVGCircleElement>, index: number) {
    onSelect?.(index);
    if (!onMove) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setFrozen({ x: dx, y: dy });
    setDragging(index);
  }

  function handleMove(event: ReactPointerEvent<SVGCircleElement>, index: number) {
    if (dragging !== index || !onMove) {
      return;
    }
    const p = toData(event);
    if (p) {
      onMove(index, snap(p.x, step?.x, dx), snap(p.y, step?.y, dy));
    }
  }

  function handleUp(event: ReactPointerEvent<SVGCircleElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(null);
    setFrozen(null);
  }

  function handleKey(event: KeyboardEvent<SVGCircleElement>, index: number) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect?.(selected === index ? null : index);
      return;
    }
    if (!onMove) {
      return;
    }
    const ux = step?.x ?? (dx[1] - dx[0]) / 100;
    const uy = step?.y ?? (dy[1] - dy[0]) / 100;
    let nx = px[index];
    let ny = py[index];
    if (event.key === "ArrowLeft") nx -= ux;
    else if (event.key === "ArrowRight") nx += ux;
    else if (event.key === "ArrowUp") ny += uy;
    else if (event.key === "ArrowDown") ny -= uy;
    else return;
    event.preventDefault();
    onMove(index, nx, ny);
  }

  const cx0 = clamp(mx, dx[0], dx[1]);
  const cy0 = clamp(my, dy[0], dy[1]);

  return (
    <div role="group" aria-label={ariaLabel} className="w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${height}`}
        className="h-auto w-full touch-none select-none rounded-xl border border-[#E2E8F0] bg-white"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={MARGIN.left} y={MARGIN.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* 网格与刻度 */}
        {yTicksAxis.ticks.map((t) => (
          <g key={`gy-${t}`}>
            <line x1={MARGIN.left} x2={W - MARGIN.right} y1={sy(t)} y2={sy(t)} stroke="#E2E8F0" strokeDasharray="3 3" />
            <text x={MARGIN.left - 8} y={sy(t) + 4} textAnchor="end" fontSize={11} fill="#475569">
              {fmt(t, tickDigitsY)}
            </text>
          </g>
        ))}
        {xTicksAxis.ticks.map((t) => (
          <g key={`gx-${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={MARGIN.top} y2={MARGIN.top + plotH} stroke="#E2E8F0" strokeDasharray="3 3" />
            <text x={sx(t)} y={MARGIN.top + plotH + 16} textAnchor="middle" fontSize={11} fill="#475569">
              {fmt(t, tickDigitsX)}
            </text>
          </g>
        ))}
        <rect x={MARGIN.left} y={MARGIN.top} width={plotW} height={plotH} fill="none" stroke="#CBD5E1" />

        {/* 四象限着色 */}
        {showQuadrants && n > 0 ? (
          <g clipPath={`url(#${clipId})`}>
            <rect x={sx(cx0)} y={MARGIN.top} width={MARGIN.left + plotW - sx(cx0)} height={sy(cy0) - MARGIN.top} fill={GREEN} fillOpacity={0.09} />
            <rect x={MARGIN.left} y={sy(cy0)} width={sx(cx0) - MARGIN.left} height={MARGIN.top + plotH - sy(cy0)} fill={GREEN} fillOpacity={0.09} />
            <rect x={MARGIN.left} y={MARGIN.top} width={sx(cx0) - MARGIN.left} height={sy(cy0) - MARGIN.top} fill={RED} fillOpacity={0.08} />
            <rect x={sx(cx0)} y={sy(cy0)} width={MARGIN.left + plotW - sx(cx0)} height={MARGIN.top + plotH - sy(cy0)} fill={RED} fillOpacity={0.08} />
            <text x={MARGIN.left + plotW - 8} y={MARGIN.top + 16} textAnchor="end" fontSize={11} fill="#166534">
              乘积为正（同高同低）
            </text>
            <text x={MARGIN.left + 8} y={MARGIN.top + 16} fontSize={11} fill="#991B1B">
              乘积为负（一高一低）
            </text>
          </g>
        ) : null}

        {/* 均值参考线 */}
        {showMeans && n > 0 ? (
          <g clipPath={`url(#${clipId})`}>
            <line x1={sx(mx)} x2={sx(mx)} y1={MARGIN.top} y2={MARGIN.top + plotH} stroke={ORANGE} strokeWidth={1.8} strokeDasharray="6 4" />
            <line x1={MARGIN.left} x2={MARGIN.left + plotW} y1={sy(my)} y2={sy(my)} stroke={ORANGE} strokeWidth={1.8} strokeDasharray="6 4" />
            <text x={sx(mx) + 4} y={MARGIN.top + plotH - 6} fontSize={11} fill="#9A3412">
              x̄ = {fmt(mx, 2)}
            </text>
            <text x={MARGIN.left + plotW - 6} y={sy(my) - 5} textAnchor="end" fontSize={11} fill="#9A3412">
              ȳ = {fmt(my, 2)}
            </text>
          </g>
        ) : null}

        {/* 回归直线 */}
        {line ? (
          <g clipPath={`url(#${clipId})`}>
            <line
              x1={sx(dx[0])}
              y1={sy(line.intercept + line.slope * dx[0])}
              x2={sx(dx[1])}
              y2={sy(line.intercept + line.slope * dx[1])}
              stroke="#0F172A"
              strokeWidth={2}
            />
          </g>
        ) : null}

        {/* 数据点 */}
        {px.map((x, i) => {
          const y = py[i];
          const product = (x - mx) * (y - my);
          const fill = colorByProduct ? (product > 1e-9 ? GREEN : product < -1e-9 ? RED : "#94A3B8") : BLUE;
          const isSelected = selected === i;
          const interactive = Boolean(onSelect || onMove);
          return (
            <g key={i}>
              <circle
                cx={sx(x)}
                cy={sy(y)}
                r={isSelected ? pointRadius + 3 : pointRadius}
                fill={fill}
                fillOpacity={0.88}
                stroke={isSelected ? "#0F172A" : "#FFFFFF"}
                strokeWidth={isSelected ? 2.5 : 1.5}
                style={{ cursor: onMove ? (dragging === i ? "grabbing" : "grab") : interactive ? "pointer" : "default" }}
                tabIndex={interactive ? 0 : undefined}
                role={interactive ? "button" : undefined}
                aria-label={interactive ? `第 ${i + 1} 个数据点：${xLabel} ${fmt(x, digits)}，${yLabel} ${fmt(y, digits)}${onMove ? "，可拖动或用方向键调整" : ""}` : undefined}
                onPointerDown={interactive ? (event) => handleDown(event, i) : undefined}
                onPointerMove={onMove ? (event) => handleMove(event, i) : undefined}
                onPointerUp={onMove ? handleUp : undefined}
                onPointerCancel={onMove ? handleUp : undefined}
                onKeyDown={interactive ? (event) => handleKey(event, i) : undefined}
              >
                <title>{`第 ${i + 1} 个：${xLabel} ${fmt(x, digits)}，${yLabel} ${fmt(y, digits)}`}</title>
              </circle>
              {showIndex || isSelected ? (
                <text x={sx(x)} y={sy(y) - pointRadius - 6} textAnchor="middle" fontSize={11} fontWeight={isSelected ? 700 : 400} fill="#0F172A" pointerEvents="none">
                  {i + 1}
                </text>
              ) : null}
            </g>
          );
        })}

        {badge ? (
          <g pointerEvents="none">
            <rect x={MARGIN.left + 8} y={MARGIN.top + 24} width={Math.max(60, badge.length * 9 + 14)} height={24} rx={6} fill="#FFFFFF" stroke="#CBD5E1" />
            <text x={MARGIN.left + 15} y={MARGIN.top + 41} fontSize={13} fontWeight={700} fill="#0F172A">
              {badge}
            </text>
          </g>
        ) : null}

        {/* 坐标轴标题 */}
        <text x={MARGIN.left + plotW / 2} y={height - 10} textAnchor="middle" fontSize={12} fill="#64748B">
          {xLabel}
        </text>
        <text x={16} y={MARGIN.top + plotH / 2} textAnchor="middle" fontSize={12} fill="#64748B" transform={`rotate(-90 16 ${MARGIN.top + plotH / 2})`}>
          {yLabel}
        </text>
      </svg>
    </div>
  );
}
