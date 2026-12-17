"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { clamp, fnum, safe } from "../utils/normal";

const W = 640;
const H = 300;
const ML = 54;
const MR = 18;
const MT = 24;
const MB = 44;
const PLOT_W = W - ML - MR;
const PLOT_H = H - MT - MB;

export interface ChartCurve {
  fn: (x: number) => number;
  color?: string;
  width?: number;
  dashed?: boolean;
  label?: string;
}

export interface ChartShade {
  lo: number;
  hi: number;
  color: string;
  opacity?: number;
  label?: string;
  /** 默认沿用第一条曲线 */
  fn?: (x: number) => number;
}

export interface ChartMarker {
  x: number;
  label?: string;
  color?: string;
  dashed?: boolean;
  /** 标签垂直方向的偏移（行），用于避免文字重叠 */
  row?: number;
  align?: "start" | "middle" | "end";
}

export interface ChartDot {
  x: number;
  y: number;
  color?: string;
  label?: string;
}

/** 水平参考线（例如累积概率 p=0.95） */
export interface ChartHLine {
  y: number;
  label?: string;
  color?: string;
}

export interface ChartHandle {
  id: string;
  x: number;
  color: string;
  label: string;
  /** 圆形手柄上显示的单个字符 */
  short?: string;
}

interface NormalChartProps {
  xMin: number;
  xMax: number;
  /** 纵轴上限；必须大于 0 */
  yMax: number;
  curves: ChartCurve[];
  shades?: ChartShade[];
  markers?: ChartMarker[];
  dots?: ChartDot[];
  hLines?: ChartHLine[];
  /** 可以拖动（或用方向键调整）的竖线；用于合格下限 L、上限 U 等 */
  handles?: ChartHandle[];
  onHandleChange?: (id: string, x: number) => void;
  /** 拖动步长 */
  step?: number;
  xLabel?: string;
  yLabel?: string;
  ariaLabel: string;
  /** 自定义悬停读数 */
  readout?: (x: number) => string;
  /** 在图下方显示图例（阴影与曲线的含义） */
  showLegend?: boolean;
  minWidth?: number;
}

function niceStep(span: number, count: number): number {
  if (!(span > 0) || !Number.isFinite(span)) {
    return 1;
  }
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const factor = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return factor * mag;
}

function niceTicks(min: number, max: number, count: number): { ticks: number[]; digits: number } {
  const step = niceStep(max - min, count);
  const digits = Math.min(5, Math.max(0, -Math.floor(Math.log10(step) + 1e-9)));
  const ticks: number[] = [];
  const start = Math.ceil(min / step - 1e-9) * step;
  for (let t = start; t <= max + step * 1e-9 && ticks.length < 40; t += step) {
    ticks.push(Math.abs(t) < step * 1e-9 ? 0 : t);
  }
  return { ticks, digits };
}

/**
 * 通用的正态曲线图（SVG）：可叠加多条曲线、多段彩色阴影、竖直标记线、曲线上的点，
 * 以及可拖动的边界线。所有内容随参数实时重绘。
 */
export function NormalChart({
  xMin,
  xMax,
  yMax,
  curves,
  shades = [],
  markers = [],
  dots = [],
  hLines = [],
  handles = [],
  onHandleChange,
  step = 0.1,
  xLabel = "x",
  yLabel = "f(x)",
  ariaLabel,
  readout,
  showLegend = true,
  minWidth = 320,
}: NormalChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const clipId = useId().replace(/:/g, "");

  const x0 = Number.isFinite(xMin) ? xMin : -1;
  const x1 = Number.isFinite(xMax) && xMax > x0 ? xMax : x0 + 1;
  const top = Number.isFinite(yMax) && yMax > 0 ? yMax : 1;

  const sx = (x: number) => ML + ((x - x0) / (x1 - x0)) * PLOT_W;
  const sy = (y: number) => MT + PLOT_H - (clamp(y, 0, top * 1.0001) / top) * PLOT_H;

  const xAxis = useMemo(() => niceTicks(x0, x1, 7), [x0, x1]);
  const yAxis = useMemo(() => niceTicks(0, top, 4), [top]);

  const first = curves[0]?.fn;

  function pathOf(fn: (x: number) => number, lo: number, hi: number, n: number, close: boolean): string {
    const a = clamp(lo, x0, x1);
    const b = clamp(hi, x0, x1);
    if (!(b > a)) {
      return "";
    }
    const parts: string[] = [];
    for (let i = 0; i <= n; i += 1) {
      const x = a + ((b - a) * i) / n;
      parts.push(`${i === 0 && !close ? "M" : "L"}${sx(x).toFixed(2)} ${sy(safe(fn(x))).toFixed(2)}`);
    }
    if (close) {
      return `M${sx(a).toFixed(2)} ${sy(0).toFixed(2)} ${parts.join(" ")} L${sx(b).toFixed(2)} ${sy(0).toFixed(2)} Z`;
    }
    return parts.join(" ");
  }

  function eventToX(event: PointerEvent<SVGElement>): number | null {
    const svg = svgRef.current;
    if (!svg) {
      return null;
    }
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) {
      return null;
    }
    const px = ((event.clientX - rect.left) / rect.width) * W;
    return x0 + ((px - ML) / PLOT_W) * (x1 - x0);
  }

  function snap(x: number): number {
    const s = step > 0 ? step : 0.01;
    return Math.round(x / s) * s;
  }

  function moveHandle(id: string, rawX: number) {
    onHandleChange?.(id, clamp(snap(rawX), x0, x1));
  }

  function handleMove(event: PointerEvent<SVGSVGElement>) {
    const x = eventToX(event);
    if (x === null) {
      return;
    }
    if (dragging) {
      moveHandle(dragging, x);
      return;
    }
    if (x >= x0 && x <= x1) {
      setHoverX(x);
    }
  }

  function endDrag(event: PointerEvent<SVGSVGElement>) {
    if (dragging) {
      svgRef.current?.releasePointerCapture(event.pointerId);
      setDragging(null);
    }
  }

  function handleKey(handle: ChartHandle, event: KeyboardEvent<SVGGElement>) {
    const delta = (event.shiftKey ? 10 : 1) * (step > 0 ? step : 0.01);
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      moveHandle(handle.id, handle.x - delta);
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      moveHandle(handle.id, handle.x + delta);
    }
  }

  const hoverY = hoverX !== null && first ? safe(first(hoverX)) : null;
  const text =
    hoverX === null
      ? null
      : readout
        ? readout(hoverX)
        : `x = ${fnum(hoverX, 3)}，f(x) = ${fnum(hoverY ?? 0, 4)}`;

  const legendItems = [
    ...shades.filter((s) => s.label).map((s) => ({ key: `s-${s.label}`, label: s.label as string, color: s.color, kind: "box" as const })),
    ...curves.filter((c) => c.label).map((c) => ({ key: `c-${c.label}`, label: c.label as string, color: c.color ?? "#1D4ED8", kind: "line" as const })),
  ];

  return (
    <div className="space-y-2">
      <div className="min-w-0 max-w-full overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-1 [contain:inline-size]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={ariaLabel}
          className="h-auto w-full select-none"
          style={{ minWidth, touchAction: dragging ? "none" : "pan-y" }}
          onPointerMove={handleMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={() => {
            if (!dragging) {
              setHoverX(null);
            }
          }}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={ML} y={MT - 4} width={PLOT_W} height={PLOT_H + 4} />
            </clipPath>
          </defs>

          {yAxis.ticks.map((t) => (
            <g key={`y${t}`}>
              <line x1={ML} x2={W - MR} y1={sy(t)} y2={sy(t)} stroke="#E2E8F0" strokeDasharray="3 3" />
              <text x={ML - 8} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="#475569">
                {t.toFixed(yAxis.digits)}
              </text>
            </g>
          ))}
          {xAxis.ticks.map((t) => (
            <g key={`x${t}`}>
              <line x1={sx(t)} x2={sx(t)} y1={MT + PLOT_H} y2={MT + PLOT_H + 5} stroke="#64748B" />
              <text x={sx(t)} y={MT + PLOT_H + 18} textAnchor="middle" fontSize="11" fill="#475569">
                {t.toFixed(xAxis.digits)}
              </text>
            </g>
          ))}
          <line x1={ML} x2={W - MR} y1={MT + PLOT_H} y2={MT + PLOT_H} stroke="#64748B" />
          <line x1={ML} x2={ML} y1={MT} y2={MT + PLOT_H} stroke="#64748B" />
          <text x={W - MR} y={H - 6} textAnchor="end" fontSize="12" fill="#334155">
            {xLabel}
          </text>
          <text x={ML + 4} y={MT - 10} fontSize="12" fill="#334155">
            {yLabel}
          </text>

          <g clipPath={`url(#${clipId})`}>
            {shades.map((shade, i) => {
              const fn = shade.fn ?? first;
              if (!fn) {
                return null;
              }
              const d = pathOf(fn, Math.min(shade.lo, shade.hi), Math.max(shade.lo, shade.hi), 160, true);
              return d ? <path key={`shade${i}`} d={d} fill={shade.color} fillOpacity={shade.opacity ?? 0.5} /> : null;
            })}
            {curves.map((curve, i) => (
              <path
                key={`curve${i}`}
                d={pathOf(curve.fn, x0, x1, 300, false)}
                fill="none"
                stroke={curve.color ?? "#1D4ED8"}
                strokeWidth={curve.width ?? 2.5}
                strokeDasharray={curve.dashed ? "6 4" : undefined}
                strokeLinejoin="round"
              />
            ))}
          </g>

          {markers.map((m, i) =>
            m.x >= x0 && m.x <= x1 ? (
              <g key={`m${i}`} pointerEvents="none">
                <line
                  x1={sx(m.x)}
                  x2={sx(m.x)}
                  y1={MT}
                  y2={MT + PLOT_H}
                  stroke={m.color ?? "#64748B"}
                  strokeWidth={1.5}
                  strokeDasharray={m.dashed === false ? undefined : "5 4"}
                />
                {m.label ? (
                  <text
                    x={sx(m.x) + (m.align === "end" ? -4 : m.align === "middle" ? 0 : 4)}
                    y={MT + 12 + (m.row ?? 0) * 13}
                    textAnchor={m.align ?? "start"}
                    fontSize="11"
                    fill={m.color ?? "#334155"}
                  >
                    {m.label}
                  </text>
                ) : null}
              </g>
            ) : null,
          )}

          {hLines.map((h, i) =>
            h.y >= 0 && h.y <= top ? (
              <g key={`h${i}`} pointerEvents="none">
                <line x1={ML} x2={W - MR} y1={sy(h.y)} y2={sy(h.y)} stroke={h.color ?? "#64748B"} strokeWidth={1.5} strokeDasharray="5 4" />
                {h.label ? (
                  <text x={W - MR - 4} y={sy(h.y) - 5} textAnchor="end" fontSize="11" fill={h.color ?? "#334155"}>
                    {h.label}
                  </text>
                ) : null}
              </g>
            ) : null,
          )}

          {dots.map((dot, i) =>
            dot.x >= x0 && dot.x <= x1 ? (
              <g key={`d${i}`} pointerEvents="none">
                <line x1={sx(dot.x)} x2={sx(dot.x)} y1={sy(dot.y)} y2={MT + PLOT_H} stroke={dot.color ?? "#EA580C"} strokeDasharray="4 3" />
                <circle cx={sx(dot.x)} cy={sy(dot.y)} r={5.5} fill={dot.color ?? "#EA580C"} stroke="#FFFFFF" strokeWidth={2} />
                {dot.label ? (
                  <text x={sx(dot.x)} y={Math.max(sy(dot.y) - 10, MT + 8)} textAnchor="middle" fontSize="11" fontWeight="600" fill={dot.color ?? "#EA580C"}>
                    {dot.label}
                  </text>
                ) : null}
              </g>
            ) : null,
          )}

          {hoverX !== null && hoverY !== null && !dragging ? (
            <g pointerEvents="none">
              <line x1={sx(hoverX)} x2={sx(hoverX)} y1={MT} y2={MT + PLOT_H} stroke="#94A3B8" strokeDasharray="3 3" />
              <circle cx={sx(hoverX)} cy={sy(hoverY)} r={4.5} fill="#F59E0B" stroke="#FFFFFF" strokeWidth={1.5} />
            </g>
          ) : null}

          {onHandleChange
            ? handles.map((handle) => {
                const cx = sx(clamp(handle.x, x0, x1));
                return (
                  <g
                    key={handle.id}
                    role="slider"
                    tabIndex={0}
                    aria-label={handle.label}
                    aria-valuemin={x0}
                    aria-valuemax={x1}
                    aria-valuenow={Number(handle.x.toFixed(3))}
                    className="cursor-ew-resize outline-none focus-visible:[&_circle]:stroke-[#F59E0B]"
                    style={{ touchAction: "none" }}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
                      setDragging(handle.id);
                    }}
                    onKeyDown={(event) => handleKey(handle, event)}
                  >
                    <rect x={cx - 14} y={MT - 6} width={28} height={PLOT_H + 12} fill="transparent" />
                    <line x1={cx} x2={cx} y1={MT} y2={MT + PLOT_H} stroke={handle.color} strokeWidth={2.5} />
                    <circle cx={cx} cy={MT + PLOT_H / 2} r={10} fill={handle.color} stroke="#FFFFFF" strokeWidth={2.5} />
                    <text x={cx} y={MT + PLOT_H / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF" pointerEvents="none">
                      {handle.short ?? handle.label.slice(0, 1)}
                    </text>
                  </g>
                );
              })
            : null}
        </svg>
      </div>
      {showLegend && legendItems.length > 0 ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#475569]">
          {legendItems.map((item) => (
            <li key={item.key} className="flex items-center gap-1.5">
              {item.kind === "box" ? (
                <span className="inline-block h-3 w-4 rounded-sm" style={{ background: item.color, opacity: 0.6 }} />
              ) : (
                <span className="inline-block h-0.5 w-4 rounded" style={{ background: item.color }} />
              )}
              {item.label}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="min-h-6 rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-sm tabular-nums text-[#334155]" role="status">
        {text ?? (onHandleChange && handles.length > 0 ? "拖动图中的彩色边界线（或用键盘方向键），也可以把鼠标/手指移到曲线上读取数值。" : "把鼠标（或手指）移到图上，读取当前位置的数值。")}
      </p>
    </div>
  );
}
