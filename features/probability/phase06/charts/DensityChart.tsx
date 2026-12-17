"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { clamp, fnum, safe, type DensityModel } from "../utils/continuous";

const W = 640;
const H = 300;
const ML = 54;
const MR = 18;
const MT = 22;
const MB = 44;
const PLOT_W = W - ML - MR;
const PLOT_H = H - MT - MB;

interface Marker {
  x: number;
  label: string;
  color?: string;
}

interface DensityChartProps {
  model: DensityModel;
  /** 阴影区间 [a, b]（横坐标）。为空则不画阴影 */
  range?: [number, number] | null;
  shadeColor?: string;
  /** 传入后，区间的左右边界变成可拖动的手柄（也支持键盘方向键） */
  onRangeChange?: (a: number, b: number) => void;
  /** 拖动/键盘调整的步长 */
  step?: number;
  /** 改画别的函数（例如分布函数 F(x)）；默认画密度 f(x) */
  fn?: (x: number) => number;
  /** 纵轴上限；默认 = 密度最大值 × 1.18 */
  yMax?: number;
  xLabel?: string;
  yLabel?: string;
  /** 标出曲线上的一个点（如当前的 x 与 f(x)） */
  point?: { x: number; y: number } | null;
  markers?: Marker[];
  /** 自定义悬停读数；默认显示 “x = …，f(x) = …” */
  formatReadout?: (x: number) => string;
  ariaLabel: string;
  curveColor?: string;
  /** 高度（CSS 像素上限）；宽度自适应 */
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
  const digits = Math.min(4, Math.max(0, -Math.floor(Math.log10(step) + 1e-9)));
  const ticks: number[] = [];
  const start = Math.ceil(min / step - 1e-9) * step;
  for (let t = start; t <= max + step * 1e-9 && ticks.length < 40; t += step) {
    ticks.push(Math.abs(t) < step * 1e-9 ? 0 : t);
  }
  return { ticks, digits };
}

function buildXs(lo: number, hi: number, n: number, breaks: number[]): number[] {
  const xs: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    xs.push(lo + ((hi - lo) * i) / n);
  }
  for (const b of breaks) {
    if (b > lo && b < hi) {
      xs.push(b);
    }
  }
  xs.sort((p, q) => p - q);
  return xs;
}

/** 密度曲线图：横轴 x、纵轴 f(x)，阴影表示区间面积（概率），区间边界可拖动 */
export function DensityChart({
  model,
  range = null,
  shadeColor = "#60A5FA",
  onRangeChange,
  step = 0.1,
  fn,
  yMax,
  xLabel = "x",
  yLabel = "f(x)",
  point = null,
  markers = [],
  formatReadout,
  ariaLabel,
  curveColor = "#1D4ED8",
  minWidth = 360,
}: DensityChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [dragging, setDragging] = useState<"a" | "b" | null>(null);
  const clipId = useId().replace(/:/g, "");
  const [x0, x1] = model.view;
  const curve = fn ?? model.pdf;
  const top = yMax ?? Math.max(model.peak * 1.18, 1e-6);
  const interactive = Boolean(onRangeChange) && range !== null;

  const sx = (x: number) => ML + ((x - x0) / (x1 - x0)) * PLOT_W;
  const sy = (y: number) => MT + PLOT_H - (clamp(y, 0, top * 1.0001) / top) * PLOT_H;

  const xAxis = useMemo(() => niceTicks(x0, x1, 7), [x0, x1]);
  const yAxis = useMemo(() => niceTicks(0, top, 4), [top]);

  const breaks = useMemo(() => {
    if (fn || model.kind !== "uniform") {
      return [];
    }
    const [lo, hi] = model.support;
    const tiny = (hi - lo) * 1e-7;
    return [lo - tiny, lo, hi, hi + tiny];
  }, [fn, model]);

  const curvePath = useMemo(() => {
    const xs = buildXs(x0, x1, 260, breaks);
    return xs
      .map((x, i) => `${i === 0 ? "M" : "L"}${sx(x).toFixed(2)} ${sy(safe(curve(x))).toFixed(2)}`)
      .join(" ");
    // sx / sy 只依赖 x0、x1、top，已包含在依赖里
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x0, x1, top, breaks, curve]);

  const shadePath = useMemo(() => {
    if (!range) {
      return "";
    }
    const lo = clamp(Math.min(range[0], range[1]), x0, x1);
    const hi = clamp(Math.max(range[0], range[1]), x0, x1);
    if (!(hi > lo)) {
      return "";
    }
    const xs = buildXs(lo, hi, 160, breaks);
    const top2 = xs.map((x) => `L${sx(x).toFixed(2)} ${sy(safe(curve(x))).toFixed(2)}`).join(" ");
    return `M${sx(lo).toFixed(2)} ${sy(0).toFixed(2)} ${top2} L${sx(hi).toFixed(2)} ${sy(0).toFixed(2)} Z`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, x0, x1, top, breaks, curve]);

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

  function applyDrag(which: "a" | "b", rawX: number) {
    if (!range || !onRangeChange) {
      return;
    }
    const lo = Math.min(range[0], range[1]);
    const hi = Math.max(range[0], range[1]);
    const value = clamp(snap(rawX), x0, x1);
    if (which === "a") {
      onRangeChange(Math.min(value, hi), hi);
    } else {
      onRangeChange(lo, Math.max(value, lo));
    }
  }

  function handleMove(event: PointerEvent<SVGSVGElement>) {
    const x = eventToX(event);
    if (x === null) {
      return;
    }
    if (dragging) {
      applyDrag(dragging, x);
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

  function handleKey(which: "a" | "b", event: KeyboardEvent<SVGGElement>) {
    if (!range) {
      return;
    }
    const delta = (event.shiftKey ? 10 : 1) * (step > 0 ? step : 0.01);
    const current = which === "a" ? Math.min(range[0], range[1]) : Math.max(range[0], range[1]);
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      applyDrag(which, current - delta);
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      applyDrag(which, current + delta);
    }
  }

  const lo = range ? Math.min(range[0], range[1]) : 0;
  const hi = range ? Math.max(range[0], range[1]) : 0;
  const hoverY = hoverX === null ? null : safe(curve(hoverX));
  const readout =
    hoverX === null
      ? null
      : formatReadout
        ? formatReadout(hoverX)
        : `x = ${fnum(hoverX, 3)}，f(x) = ${fnum(hoverY ?? 0, 4)}`;

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-1">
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

          {/* 网格与坐标轴 */}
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
          <text x={ML + 4} y={MT - 8} fontSize="12" fill="#334155">
            {yLabel}
          </text>

          <g clipPath={`url(#${clipId})`}>
            {shadePath ? <path d={shadePath} fill={shadeColor} fillOpacity={0.5} /> : null}
            <path d={curvePath} fill="none" stroke={curveColor} strokeWidth={2.5} strokeLinejoin="round" />
          </g>

          {/* 标记线 */}
          {markers.map((m) =>
            m.x >= x0 && m.x <= x1 ? (
              <g key={`${m.label}${m.x}`}>
                <line
                  x1={sx(m.x)}
                  x2={sx(m.x)}
                  y1={MT}
                  y2={MT + PLOT_H}
                  stroke={m.color ?? "#16A34A"}
                  strokeDasharray="5 4"
                />
                <text x={sx(m.x) + 4} y={MT + 12} fontSize="11" fill={m.color ?? "#166534"}>
                  {m.label}
                </text>
              </g>
            ) : null,
          )}

          {/* 悬停十字线 */}
          {hoverX !== null && hoverY !== null ? (
            <g pointerEvents="none">
              <line x1={sx(hoverX)} x2={sx(hoverX)} y1={MT} y2={MT + PLOT_H} stroke="#94A3B8" strokeDasharray="3 3" />
              <circle cx={sx(hoverX)} cy={sy(hoverY)} r={4.5} fill="#F59E0B" stroke="#FFFFFF" strokeWidth={1.5} />
            </g>
          ) : null}

          {point && point.x >= x0 && point.x <= x1 ? (
            <g pointerEvents="none">
              <line x1={sx(point.x)} x2={sx(point.x)} y1={sy(point.y)} y2={MT + PLOT_H} stroke="#EA580C" strokeDasharray="4 3" />
              <circle cx={sx(point.x)} cy={sy(point.y)} r={5.5} fill="#EA580C" stroke="#FFFFFF" strokeWidth={2} />
            </g>
          ) : null}

          {/* 可拖动的区间边界 */}
          {interactive && range
            ? (["a", "b"] as const).map((which) => {
                const value = which === "a" ? lo : hi;
                const cx = sx(clamp(value, x0, x1));
                return (
                  <g
                    key={which}
                    role="slider"
                    tabIndex={0}
                    aria-label={which === "a" ? "左边界 a" : "右边界 b"}
                    aria-valuemin={x0}
                    aria-valuemax={x1}
                    aria-valuenow={Number(value.toFixed(3))}
                    className="cursor-ew-resize outline-none focus-visible:[&_circle]:stroke-[#F59E0B]"
                    style={{ touchAction: "none" }}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
                      setDragging(which);
                    }}
                    onKeyDown={(event) => handleKey(which, event)}
                  >
                    <rect x={cx - 14} y={MT - 6} width={28} height={PLOT_H + 12} fill="transparent" />
                    <line x1={cx} x2={cx} y1={MT} y2={MT + PLOT_H} stroke="#DC2626" strokeWidth={2.5} />
                    <circle cx={cx} cy={MT + PLOT_H / 2} r={9} fill="#DC2626" stroke="#FFFFFF" strokeWidth={2.5} />
                    <text x={cx} y={MT + PLOT_H / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF" pointerEvents="none">
                      {which}
                    </text>
                  </g>
                );
              })
            : null}
        </svg>
      </div>
      <p className="min-h-6 rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-sm tabular-nums text-[#334155]" role="status">
        {readout ?? (interactive ? "拖动红色边界 a、b（也可以用键盘方向键），或把鼠标移到曲线上读取数值。" : "把鼠标（或手指）移到图上，读取当前位置的数值。")}
      </p>
    </div>
  );
}
